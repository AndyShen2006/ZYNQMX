"use strict";

const path = require("path");
const vscode = require("vscode");
const { DEVICES, PERIPHERALS } = require("./catalog");
const { DEFAULT_MANIFEST, loadConfig, saveConfig, validateConfig } = require("./config");
const { runVivado } = require("./generator");
const { runVitis } = require("./software");
const {
  findXsdb,
  prepareHardwareOperation,
  assertArtifacts,
  ensureHardwareServer,
  runHardwareOperation
} = require("./hardware");
const { getDesignerHtml } = require("./webview");

class ZynqMxController {
  constructor(context, options = {}) {
    this.context = context;
    this.namespace = options.namespace || "zynqMx";
    this.manifestSetting = options.manifestSetting || "manifest";
    this.title = options.title || "ZYNQMX";
    this.extensionRoot = options.extensionRoot || context.extensionPath;
    this.views = new Set();
    this.output = vscode.window.createOutputChannel(options.outputName || this.title);
    this.running = null;
    this.ownedHwServer = null;
    context.subscriptions.push(
      this.output,
      { dispose: () => this.ownedHwServer?.kill("SIGTERM") }
    );
  }

  resolveWebviewView(view) {
    this.configureWebview(view.webview);
    this.views.add(view.webview);
    view.onDidDispose(() => this.views.delete(view.webview));
  }

  openPanel() {
    const panel = vscode.window.createWebviewPanel(
      `${this.namespace}.designer`,
      this.title,
      vscode.ViewColumn.Active,
      { enableScripts: true, retainContextWhenHidden: true }
    );
    this.configureWebview(panel.webview);
    this.views.add(panel.webview);
    panel.onDidDispose(() => this.views.delete(panel.webview));
    return panel;
  }

  configureWebview(webview) {
    webview.options = { enableScripts: true };
    webview.html = getDesignerHtml(webview, this.title);
    webview.onDidReceiveMessage((message) => this.handleMessage(webview, message));
  }

  workspaceRoot() {
    const folder = vscode.workspace.workspaceFolders?.[0];
    if (!folder) throw new Error("请先打开一个 Zynq 工程工作区");
    return folder.uri.fsPath;
  }

  configPath() {
    const configured = vscode.workspace.getConfiguration(this.namespace)
      .get(this.manifestSetting, DEFAULT_MANIFEST);
    return path.resolve(this.workspaceRoot(), configured);
  }

  settings() {
    const config = vscode.workspace.getConfiguration(this.namespace);
    return {
      vivadoPath: config.get("vivadoPath", ""),
      vitisPath: config.get("vitisPath", ""),
      xsdbPath: config.get("xsdbPath", ""),
      programFlashPath: config.get("programFlashPath", ""),
      hwServerPath: config.get("hwServerPath", "")
    };
  }

  async handleMessage(webview, message) {
    try {
      if (message.command === "ready") {
        this.sendState(webview);
      } else if (message.command === "save") {
        const saved = saveConfig(this.configPath(), message.config);
        this.broadcastState(saved);
        this.status("Zynq 配置已保存");
      } else {
        const saved = saveConfig(this.configPath(), message.config);
        this.broadcastState(saved);
        if (message.command === "generate") await this.generate(saved);
        else if (message.command === "buildSoftware") await this.buildSoftware(saved);
        else if (message.command === "listTargets") await this.deploy("targets", saved);
        else if (message.command === "programBitstream") {
          await this.deploy("program-bitstream", saved);
        } else if (message.command === "programFlash") {
          await this.deploy("program-flash", saved);
        } else if (message.command === "runApplication") {
          await this.deploy("run", saved);
        } else if (message.command === "debugApplication") {
          await this.debug(saved);
        }
      }
    } catch (error) {
      this.status(error.message, true);
      vscode.window.showErrorMessage(`${this.title}: ${error.message}`);
    }
  }

  sendState(webview) {
    const config = loadConfig(this.configPath(), true);
    webview.postMessage({
      command: "state",
      config,
      devices: DEVICES,
      peripherals: PERIPHERALS,
      configPath: this.configPath()
    });
  }

  broadcastState(config) {
    const message = {
      command: "state",
      config,
      devices: DEVICES,
      peripherals: PERIPHERALS,
      configPath: this.configPath()
    };
    for (const webview of this.views) webview.postMessage(message);
  }

  status(text, error = false) {
    for (const webview of this.views) {
      webview.postMessage({ command: "status", text, error });
    }
  }

  setBusy(value) {
    for (const webview of this.views) {
      webview.postMessage({ command: "busy", value });
    }
  }

  async generate(config = null) {
    if (this.running) throw new Error("已有 ZYNQMX 任务正在运行");
    const input = config || loadConfig(this.configPath(), false);
    const { config: normalized, errors } = validateConfig(input);
    if (errors.length) throw new Error(errors.join("\n"));
    this.output.clear();
    this.output.show(true);
    this.setBusy(true);
    try {
      await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: `${this.title}: 生成 Zynq PS Block Design`,
        cancellable: true
      }, async (progress, token) => {
        progress.report({ message: "写出 Tcl 并启动 Vivado batch…" });
        const task = runVivado({
          config: normalized,
          configPath: this.configPath(),
          extensionRoot: this.extensionRoot,
          ...this.settings(),
          onOutput: (text) => {
            this.output.append(text);
            if (text.includes("ZYNQMX|START")) progress.report({ message: "创建 processing_system7…" });
            if (text.includes("ZYNQMX|DONE")) progress.report({ message: "导出 XSA…" });
          }
        });
        this.running = task.child;
        token.onCancellationRequested(() => task.child.kill("SIGTERM"));
        await task.completion;
      });
      this.status("BD、PS7 Tcl 和 XSA 生成完成");
      vscode.window.showInformationMessage(`${this.title}: BD、PS7 Tcl 和 XSA 生成完成`);
    } finally {
      this.running = null;
      this.setBusy(false);
    }
  }

  async buildSoftware(config = null, xsaPath = "") {
    if (this.running) throw new Error("已有 ZYNQMX 任务正在运行");
    const input = config || loadConfig(this.configPath(), false);
    const { config: normalized, errors } = validateConfig(input);
    if (errors.length) throw new Error(errors.join("\n"));
    this.output.clear();
    this.output.show(true);
    this.setBusy(true);
    try {
      await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: `${this.title}: 构建 PS 软件平台`,
        cancellable: true
      }, async (progress, token) => {
        progress.report({ message: "启动 vitis -s，创建 platform / domain / BSP…" });
        const task = runVitis({
          config: normalized,
          configPath: this.configPath(),
          extensionRoot: this.extensionRoot,
          vitisPath: this.settings().vitisPath,
          xsaPath,
          onOutput: (text) => {
            this.output.append(text);
            if (text.includes("ZYNQMX|SW|PLATFORM")) {
              progress.report({ message: "Platform、domain 与 BSP 已生成…" });
            }
            const application = text.match(/ZYNQMX\|SW\|APP\|([^\r\n]+)/);
            if (application) progress.report({ message: `构建 ${application[1]}…` });
          }
        });
        this.running = task.child;
        token.onCancellationRequested(() => task.child.kill("SIGTERM"));
        await task.completion;
      });
      this.status("Platform、BSP、FSBL 与应用构建完成");
      vscode.window.showInformationMessage(`${this.title}: vitis -s 软件构建完成`);
    } finally {
      this.running = null;
      this.setBusy(false);
    }
  }

  async deploy(operation, config = null) {
    if (this.running) throw new Error("已有 ZYNQMX 任务正在运行");
    const input = config || loadConfig(this.configPath(), false);
    const labels = {
      targets: "扫描 JTAG Targets",
      "program-bitstream": "JTAG 下载 bitstream",
      "program-flash": "烧录 QSPI Flash",
      run: "下载并运行 PS 应用"
    };
    this.output.clear();
    this.output.show(true);
    this.setBusy(true);
    this.running = { operation };
    try {
      await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: `${this.title}: ${labels[operation]}`,
        cancellable: false
      }, () => runHardwareOperation({
        config: input,
        configPath: this.configPath(),
        operation,
        ...this.settings(),
        onOutput: (text) => this.output.append(text)
      }));
      this.status(`${labels[operation]}完成`);
      vscode.window.showInformationMessage(`${this.title}: ${labels[operation]}完成`);
    } finally {
      this.running = null;
      this.setBusy(false);
    }
  }

  async debug(config = null) {
    if (this.running) throw new Error("已有 ZYNQMX 任务正在运行");
    const input = config || loadConfig(this.configPath(), false);
    const request = prepareHardwareOperation(input, this.configPath(), "debug");
    assertArtifacts(request);
    this.output.show(true);
    const server = await ensureHardwareServer({
      config: request.config,
      hwServerPath: this.settings().hwServerPath,
      onOutput: (text) => this.output.append(text)
    });
    if (server.owned) this.ownedHwServer = server.child;
    const terminal = vscode.window.createTerminal({
      name: "ZYNQMX XSDB Debug",
      shellPath: findXsdb(this.settings().xsdbPath),
      shellArgs: ["-interactive", request.scriptPath],
      cwd: request.root
    });
    terminal.show();
    this.status("XSDB 调试终端已打开；可使用 stop、stp、nxt、print、bt 等命令");
  }

  validateCurrent() {
    const config = loadConfig(this.configPath(), false);
    const { errors } = validateConfig(config);
    if (errors.length) throw new Error(errors.join("\n"));
    vscode.window.showInformationMessage(`${this.title}: 配置校验通过`);
  }
}

module.exports = { ZynqMxController };
