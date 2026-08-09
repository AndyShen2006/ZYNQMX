"use strict";

const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { DEVICES, PERIPHERALS, propertiesFromConfig } = require("../src/catalog");
const {
  APPLICATION_TEMPLATES,
  FLASH_TYPES,
  defaultConfig,
  normalizeConfig,
  validateConfig
} = require("../src/config");
const {
  buildPropertiesTcl,
  buildSystemTcl,
  writeGeneratedFiles,
  buildRequestTcl
} = require("../src/generator");
const { getDesignerHtml } = require("../src/webview");
const { buildSoftwareRequest, resolveInsideProject } = require("../src/software");
const {
  parseServerUrl,
  xsdbScript,
  prepareHardwareOperation,
  requiredArtifacts,
  releaseOwnedServer
} = require("../src/hardware");

const tests = [];
function test(name, callback) {
  tests.push({ name, callback });
}

test("first stage supports XC7Z010 and XC7Z020 only", () => {
  assert.deepStrictEqual(Object.keys(DEVICES), ["xc7z010", "xc7z020"]);
  assert.match(DEVICES.xc7z010.parts[0], /^xc7z010/);
  assert.match(DEVICES.xc7z020.parts[0], /^xc7z020/);
});

test("catalog includes basic Zynq peripherals", () => {
  for (const key of ["i2c0", "i2c1", "spi0", "spi1", "uart0", "uart1", "gpio", "sdio0", "enet0", "usb0", "qspi"]) {
    assert.ok(PERIPHERALS[key], `missing ${key}`);
  }
});

test("normalization creates PL, software, FreeRTOS and deployment defaults", () => {
  const config = normalizeConfig({ device: "xc7z010" });
  assert.strictEqual(config.part, "xc7z010clg400-1");
  assert.strictEqual(config.clocks.length, 4);
  assert.strictEqual(config.software.platform.processor, "ps7_cortexa9_0");
  assert.strictEqual(config.software.platform.freertos.tickRateHz, 100);
  assert.strictEqual(config.deployment.flash.type, "qspi-x4-single");
  assert.strictEqual(config.deployment.debug.stopAt, "main");
});

test("MIO conflicts are rejected before Vivado", () => {
  const config = defaultConfig();
  config.peripherals.uart0.enabled = true;
  config.peripherals.uart0.route = "MIO 46 .. 47";
  config.peripherals.can0.enabled = true;
  config.peripherals.can0.route = "MIO 46 .. 47";
  const { errors } = validateConfig(config);
  assert.ok(errors.some((error) => error.includes("MIO 冲突")));
});

test("PS7 properties map peripherals clocks and AXI ports", () => {
  const config = defaultConfig();
  config.peripherals.i2c0.enabled = true;
  config.peripherals.i2c0.route = "EMIO";
  config.peripherals.uart0.enabled = true;
  config.peripherals.uart0.route = "MIO 46 .. 47";
  const properties = propertiesFromConfig(config);
  assert.strictEqual(properties.PCW_I2C0_PERIPHERAL_ENABLE, 1);
  assert.strictEqual(properties.PCW_I2C0_I2C0_IO, "EMIO");
  assert.strictEqual(properties.PCW_UART0_UART0_IO, "MIO 46 .. 47");
  assert.strictEqual(properties.PCW_EN_CLK0_PORT, 1);
  assert.strictEqual(properties.PCW_USE_M_AXI_GP0, 1);
});

test("generated Tcl creates a processing_system7 BD", () => {
  const config = defaultConfig();
  assert.match(buildPropertiesTcl(config), /CONFIG\.PCW_USE_M_AXI_GP0/);
  assert.match(buildSystemTcl(config), /create_bd_cell.*processing_system7/);
  assert.match(buildSystemTcl(config), /validate_bd_design/);
});

test("emit writes deterministic integration files", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "zynqmx-test-"));
  try {
    const configPath = path.join(directory, "zynqmx.json");
    const config = defaultConfig();
    config.outputDirectory = "generated";
    const result = writeGeneratedFiles(config, configPath);
    assert.ok(fs.existsSync(result.propertiesPath));
    assert.ok(fs.existsSync(result.systemPath));
    assert.ok(fs.existsSync(result.summaryPath));
    const request = buildRequestTcl(config, configPath);
    assert.ok(!request.text.includes(directory));
    assert.match(request.text, /binary decode base64/);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("standalone and FreeRTOS domains validate compatible app templates", () => {
  assert.ok(APPLICATION_TEMPLATES.includes("FreeRTOS Hello World"));
  const config = defaultConfig();
  config.software.platform.os = "freertos10_xilinx";
  config.software.platform.domain = "freertos_domain";
  config.peripherals.ttc0.enabled = true;
  config.software.applications[0].template = "FreeRTOS Hello World";
  config.software.applications[0].sources = "";
  assert.deepStrictEqual(validateConfig(config).errors, []);
  config.software.platform.freertos.totalHeapSize = 512;
  assert.ok(validateConfig(config).errors.some((error) => error.includes("totalHeapSize")));
  config.software.platform.freertos.totalHeapSize = 65536;
  config.software.applications[0].template = "Hello World";
  assert.ok(validateConfig(config).errors.some((error) => error.includes("standalone")));
});

test("software request is JSON for vitis -s and allows template-only sources", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "zynqmx-sw-test-"));
  try {
    const config = defaultConfig();
    config.software.workspace = "build/vitis";
    config.software.outputDirectory = "build/hw";
    config.software.applications[0].sources = "";
    const request = buildSoftwareRequest(config, path.join(directory, "zynqmx.json"), {
      xsaPath: path.join(directory, "build/hw/system.xsa")
    });
    const parsed = JSON.parse(request.text);
    assert.strictEqual(parsed.platform.os, "standalone");
    assert.strictEqual(parsed.applications[0].sourcesPath, "");
    assert.strictEqual(request.workspace, path.join(directory, "build/vitis"));
    assert.throws(() => resolveInsideProject(directory, ".", "workspace"), /子目录/);
    assert.throws(() => resolveInsideProject(directory, "../outside", "workspace"), /子目录/);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("Vitis Python backend uses Unified API and maps FreeRTOS parameters", () => {
  const script = fs.readFileSync(
    path.join(__dirname, "..", "scripts", "build_software.py"),
    "utf8"
  );
  assert.match(script, /import vitis/);
  assert.match(script, /create_platform_component/);
  assert.match(script, /freertos_tick_rate/);
  assert.match(script, /freertos_total_heap_size/);
  assert.ok(!script.includes("xsct"));
});

test("hardware scripts cover target scan, bitstream, run and debug", () => {
  const config = defaultConfig();
  const root = "/tmp/zynqmx-hw-project";
  const targets = xsdbScript(config, root, "targets").text;
  const program = xsdbScript(config, root, "program-bitstream").text;
  const run = xsdbScript(config, root, "run").text;
  const debug = xsdbScript(config, root, "debug").text;
  assert.match(targets, /puts \[targets\]/);
  assert.match(program, /fpga -file/);
  assert.match(run, /loadhw -hw/);
  assert.match(run, /source \$zynqmx_ps7_init/);
  assert.match(run, /dow \$zynqmx_application/);
  assert.match(debug, /bpadd -addr &main/);
  assert.match(debug, /binary decode base64/);
  assert.ok(!debug.includes(root));
});

test("flash and hw_server configuration resolves required artifacts", () => {
  assert.ok(FLASH_TYPES.includes("qspi-x4-single"));
  assert.deepStrictEqual(parseServerUrl("tcp:localhost:3121"), {
    host: "localhost",
    port: 3121
  });
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "zynqmx-hw-test-"));
  try {
    const config = defaultConfig();
    config.deployment.bootImage = "build/BOOT.BIN";
    config.deployment.fsbl = "build/fsbl.elf";
    const request = prepareHardwareOperation(
      config,
      path.join(directory, "zynqmx.json"),
      "program-flash"
    );
    assert.deepStrictEqual(requiredArtifacts(request), [
      path.join(directory, "build/BOOT.BIN"),
      path.join(directory, "build/fsbl.elf")
    ]);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test("owned hw_server release detaches the child and captured pipes", () => {
  const calls = [];
  const child = {
    exitCode: null,
    stdout: { destroy: () => calls.push("stdout") },
    stderr: { destroy: () => calls.push("stderr") },
    kill: (signal) => calls.push(signal),
    unref: () => calls.push("unref")
  };
  releaseOwnedServer({ owned: true, child });
  assert.deepStrictEqual(calls, ["stdout", "stderr", "SIGTERM", "unref"]);
  releaseOwnedServer({ owned: false, child });
  assert.strictEqual(calls.length, 4);
});

test("designer contains PS, FreeRTOS, QSPI and debug views", () => {
  const html = getDesignerHtml({ cspSource: "vscode-webview://test" });
  assert.match(html, /引脚与外设/);
  assert.match(html, /Platform \/ BSP \/ App/);
  assert.match(html, /FreeRTOS Kernel \/ BSP/);
  assert.match(html, /下载与调试/);
  assert.match(html, /烧录 QSPI/);
  assert.match(html, /打开 XSDB 调试终端/);
  assert.match(html, /vitis -s/);
});

test("JSON schema includes FreeRTOS and deployment controls", () => {
  const schema = JSON.parse(fs.readFileSync(
    path.join(__dirname, "..", "schemas", "zynqmx.schema.json"),
    "utf8"
  ));
  assert.ok(schema.$defs.freertos.properties.tickRateHz);
  assert.ok(schema.$defs.deployment.properties.flash);
  assert.ok(schema.$defs.platform.properties.os.enum.includes("freertos10_xilinx"));
});

let failures = 0;
for (const { name, callback } of tests) {
  try {
    callback();
    process.stdout.write(`✓ ${name}\n`);
  } catch (error) {
    failures += 1;
    process.stderr.write(`✗ ${name}\n${error.stack}\n`);
  }
}
process.stdout.write(`\n${tests.length - failures}/${tests.length} tests passed\n`);
if (failures) process.exitCode = 1;
