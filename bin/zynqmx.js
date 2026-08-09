#!/usr/bin/env node
"use strict";

const path = require("path");
const { loadConfig, validateConfig } = require("../src/config");
const { propertiesFromConfig } = require("../src/catalog");
const { runVivado, writeGeneratedFiles } = require("../src/generator");
const { runVitis } = require("../src/software");
const { runHardwareOperation, runInteractiveDebug } = require("../src/hardware");

function parseArguments(argv) {
  const result = {
    command: argv[2] || "help",
    manifest: "zynqmx.json",
    vivado: "",
    vitis: "",
    xsdb: "",
    programFlash: "",
    hwServer: "",
    xsa: ""
  };
  for (let index = 3; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === "--manifest") result.manifest = argv[++index];
    else if (value === "--vivado") result.vivado = argv[++index];
    else if (value === "--vitis") result.vitis = argv[++index];
    else if (value === "--xsdb") result.xsdb = argv[++index];
    else if (value === "--program-flash") result.programFlash = argv[++index];
    else if (value === "--hw-server") result.hwServer = argv[++index];
    else if (value === "--xsa") result.xsa = argv[++index];
    else throw new Error(`未知参数: ${value}`);
  }
  return result;
}

function help() {
  process.stdout.write(`ZYNQMX CLI

zynqmx validate [--manifest zynqmx.json]
zynqmx properties [--manifest zynqmx.json]
zynqmx emit [--manifest zynqmx.json]
zynqmx generate [--manifest zynqmx.json] [--vivado /path/to/vivado]
zynqmx software [--manifest zynqmx.json] [--xsa platform.xsa] [--vitis /path/to/vitis]
zynqmx all [--manifest zynqmx.json] [--vivado /path/to/vivado] [--vitis /path/to/vitis]
zynqmx targets [--manifest zynqmx.json] [--xsdb /path/to/xsdb]
zynqmx program-bitstream [--manifest zynqmx.json] [--xsdb /path/to/xsdb]
zynqmx program-flash [--manifest zynqmx.json] [--program-flash /path/to/program_flash]
zynqmx run [--manifest zynqmx.json] [--xsdb /path/to/xsdb]
zynqmx debug [--manifest zynqmx.json] [--xsdb /path/to/xsdb]

硬件命令都可用 --hw-server /path/to/hw_server 覆盖工具路径。
`);
}

async function main() {
  const args = parseArguments(process.argv);
  if (args.command === "help" || args.command === "--help" || args.command === "-h") {
    help();
    return;
  }
  const configPath = path.resolve(args.manifest);
  const config = loadConfig(configPath, false);
  const result = validateConfig(config);
  if (result.errors.length) throw new Error(result.errors.join("\n"));
  const extensionRoot = path.resolve(__dirname, "..");
  const output = (text) => process.stdout.write(text);
  if (args.command === "validate") {
    process.stdout.write(`OK: ${configPath} (${config.device}, ${config.part})\n`);
  } else if (args.command === "properties") {
    process.stdout.write(`${JSON.stringify(propertiesFromConfig(config), null, 2)}\n`);
  } else if (args.command === "emit") {
    const generated = writeGeneratedFiles(config, configPath);
    process.stdout.write(`Tcl: ${generated.systemPath}\nProperties: ${generated.propertiesPath}\n`);
  } else if (args.command === "generate") {
    const task = runVivado({
      config,
      configPath,
      extensionRoot,
      vivadoPath: args.vivado,
      onOutput: output
    });
    await task.completion;
  } else if (args.command === "software") {
    const task = runVitis({
      config,
      configPath,
      extensionRoot,
      vitisPath: args.vitis,
      xsaPath: args.xsa,
      onOutput: output
    });
    await task.completion;
  } else if (args.command === "all") {
    const hardware = runVivado({
      config,
      configPath,
      extensionRoot,
      vivadoPath: args.vivado,
      onOutput: output
    });
    const hardwareResult = await hardware.completion;
    const software = runVitis({
      config,
      configPath,
      extensionRoot,
      vitisPath: args.vitis,
      xsaPath: hardwareResult.xsaPath,
      onOutput: output
    });
    await software.completion;
  } else if (["targets", "program-bitstream", "program-flash", "run"].includes(args.command)) {
    await runHardwareOperation({
      config,
      configPath,
      operation: args.command,
      xsdbPath: args.xsdb,
      programFlashPath: args.programFlash,
      hwServerPath: args.hwServer,
      onOutput: output
    });
  } else if (args.command === "debug") {
    await runInteractiveDebug({
      config,
      configPath,
      xsdbPath: args.xsdb,
      hwServerPath: args.hwServer,
      onOutput: output
    });
  } else {
    throw new Error(`未知命令: ${args.command}`);
  }
}

main().catch((error) => {
  process.stderr.write(`ZYNQMX: ${error.message}\n`);
  process.exitCode = 1;
});
