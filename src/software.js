"use strict";

const childProcess = require("child_process");
const fs = require("fs");
const path = require("path");
const { validateConfig } = require("./config");

function findVitis(configuredPath = "") {
  const candidates = [
    configuredPath,
    process.env.ZYNQMX_VITIS,
    process.env.XILINX_VITIS ? path.join(process.env.XILINX_VITIS, "bin", "vitis") : "",
    "vitis",
    "/tools/Xilinx/Vitis/2024.2/bin/vitis",
    "/opt/Xilinx/Vitis/2024.2/bin/vitis"
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (candidate === "vitis" || fs.existsSync(candidate)) return candidate;
  }
  return "vitis";
}

function resolveInsideProject(root, configured, label) {
  const resolved = path.resolve(root, configured);
  const relative = path.relative(root, resolved);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`${label} 必须是工程目录内的子目录`);
  }
  return resolved;
}

function buildSoftwareRequest(input, configPath, options = {}) {
  const { config, errors } = validateConfig(input);
  if (errors.length) throw new Error(`ZYNQMX 配置错误:\n- ${errors.join("\n- ")}`);
  const root = path.dirname(path.resolve(configPath));
  const software = config.software;
  const xsaPath = path.resolve(root, options.xsaPath || software.xsa);
  const workspace = resolveInsideProject(root, software.workspace, "software.workspace");
  const outputDirectory = resolveInsideProject(
    root,
    software.outputDirectory,
    "software.outputDirectory"
  );
  const applications = software.applications.map((application) => ({
    ...application,
    sourcesPath: application.sources.trim() ? path.resolve(root, application.sources) : ""
  }));
  const data = {
    schemaVersion: 1,
    root,
    xsa: xsaPath,
    workspace,
    outputDirectory,
    platform: software.platform,
    applications
  };
  return {
    config,
    root,
    xsaPath,
    workspace,
    outputDirectory,
    applications,
    data,
    text: `${JSON.stringify(data, null, 2)}\n`
  };
}

function prepareSoftwareRequest(input, configPath, options = {}) {
  const request = buildSoftwareRequest(input, configPath, options);
  if (!fs.existsSync(request.xsaPath)) {
    throw new Error(`找不到硬件平台 XSA: ${request.xsaPath}`);
  }
  for (const application of request.applications) {
    if (application.sourcesPath && !fs.existsSync(application.sourcesPath)) {
      throw new Error(`${application.name} 源码目录不存在: ${application.sourcesPath}`);
    }
  }
  const requestDirectory = path.join(request.root, ".zynqmx");
  fs.mkdirSync(requestDirectory, { recursive: true });
  const requestPath = path.join(requestDirectory, "software-request.json");
  fs.writeFileSync(requestPath, request.text, "utf8");
  return { ...request, requestDirectory, requestPath };
}

function runVitis({
  config,
  configPath,
  extensionRoot,
  vitisPath = "",
  xsaPath = "",
  onOutput = () => {}
}) {
  const request = prepareSoftwareRequest(config, configPath, { xsaPath });
  const executable = findVitis(vitisPath);
  const scriptPath = path.join(extensionRoot, "scripts", "build_software.py");
  const args = ["-s", scriptPath];
  const env = {
    ...process.env,
    ZYNQMX_REQUEST_FILE: request.requestPath,
    XILINX_VITIS_DATA_DIR: path.join(request.requestDirectory, "vitis-data")
  };
  const child = childProcess.spawn(executable, args, {
    cwd: request.root,
    env,
    stdio: ["ignore", "pipe", "pipe"]
  });
  child.stdout.on("data", (chunk) => onOutput(chunk.toString()));
  child.stderr.on("data", (chunk) => onOutput(chunk.toString()));
  const completion = new Promise((resolve, reject) => {
    child.on("error", (error) => reject(
      new Error(`无法启动 Vitis Unified CLI (${executable}): ${error.message}`)
    ));
    child.on("close", (code, signal) => {
      if (code === 0) resolve({ code, ...request });
      else reject(new Error(
        `ZYNQMX vitis -s 软件构建失败 (code=${code}, signal=${signal || "none"})`
      ));
    });
  });
  return { child, completion, command: [executable, ...args], ...request };
}

module.exports = {
  findVitis,
  resolveInsideProject,
  buildSoftwareRequest,
  prepareSoftwareRequest,
  runVitis
};
