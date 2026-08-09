"use strict";

function getDesignerHtml(webview, title = "ZYNQMX") {
  const nonce = makeNonce();
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy"
        content="default-src 'none'; style-src ${webview.cspSource} 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
  <style nonce="${nonce}">
    :root { color-scheme: light dark; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      color: var(--vscode-foreground);
      background: var(--vscode-editor-background);
      font: 13px/1.45 var(--vscode-font-family);
      min-width: 760px;
    }
    button, input, select { font: inherit; }
    button {
      border: 1px solid var(--vscode-button-border, transparent);
      border-radius: 4px;
      padding: 6px 12px;
      color: var(--vscode-button-foreground);
      background: var(--vscode-button-background);
      cursor: pointer;
    }
    button:hover { background: var(--vscode-button-hoverBackground); }
    button.secondary {
      color: var(--vscode-foreground);
      background: var(--vscode-button-secondaryBackground);
    }
    input, select {
      width: 100%;
      min-width: 0;
      padding: 6px 8px;
      color: var(--vscode-input-foreground);
      background: var(--vscode-input-background);
      border: 1px solid var(--vscode-input-border, transparent);
      border-radius: 3px;
      outline: none;
    }
    input:focus, select:focus { border-color: var(--vscode-focusBorder); }
    input[type=checkbox] { width: auto; }
    header {
      height: 54px;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 16px;
      border-bottom: 1px solid var(--vscode-panel-border);
      background: var(--vscode-titleBar-activeBackground);
      position: sticky;
      top: 0;
      z-index: 20;
    }
    .brand { font-size: 18px; font-weight: 750; letter-spacing: .3px; }
    .subtitle { color: var(--vscode-descriptionForeground); margin-right: auto; }
    header select { width: 165px; }
    .tabs {
      display: flex;
      padding: 0 16px;
      border-bottom: 1px solid var(--vscode-panel-border);
      background: var(--vscode-editorGroupHeader-tabsBackground);
    }
    .tab {
      padding: 10px 16px;
      border: 0;
      border-radius: 0;
      color: var(--vscode-foreground);
      background: transparent;
      border-bottom: 2px solid transparent;
    }
    .tab.active {
      border-bottom-color: var(--vscode-focusBorder);
      background: var(--vscode-tab-activeBackground);
    }
    #issues {
      display: none;
      margin: 12px 16px 0;
      padding: 9px 12px;
      border: 1px solid var(--vscode-inputValidation-errorBorder);
      background: var(--vscode-inputValidation-errorBackground);
      color: var(--vscode-inputValidation-errorForeground);
      border-radius: 5px;
      white-space: pre-wrap;
    }
    #issues.show { display: block; }
    .page { display: none; padding: 16px; }
    .page.active { display: block; }
    .pin-layout {
      display: grid;
      grid-template-columns: minmax(250px, 1fr) minmax(420px, 2fr) minmax(260px, 1fr);
      gap: 14px;
      min-height: 590px;
    }
    .panel {
      border: 1px solid var(--vscode-panel-border);
      border-radius: 7px;
      overflow: hidden;
      background: var(--vscode-sideBar-background);
    }
    .panel-title {
      padding: 9px 12px;
      font-weight: 700;
      background: var(--vscode-sideBarSectionHeader-background);
      border-bottom: 1px solid var(--vscode-panel-border);
    }
    .panel-body { padding: 11px; }
    .group-title {
      margin: 12px 0 6px;
      color: var(--vscode-descriptionForeground);
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: .7px;
    }
    .group-title:first-child { margin-top: 0; }
    .peripheral-row {
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      gap: 8px;
      padding: 7px 8px;
      border-radius: 4px;
      cursor: pointer;
    }
    .peripheral-row:hover, .peripheral-row.selected {
      background: var(--vscode-list-hoverBackground);
    }
    .peripheral-row .route { color: var(--vscode-descriptionForeground); font-size: 11px; }
    .dot { width: 9px; height: 9px; border-radius: 50%; background: var(--vscode-disabledForeground); }
    .enabled .dot { background: var(--vscode-testing-iconPassed); box-shadow: 0 0 0 3px color-mix(in srgb, var(--vscode-testing-iconPassed) 20%, transparent); }
    .chip-canvas {
      padding: 18px;
      min-height: 590px;
      background-image:
        linear-gradient(var(--vscode-panel-border) 1px, transparent 1px),
        linear-gradient(90deg, var(--vscode-panel-border) 1px, transparent 1px);
      background-size: 24px 24px;
    }
    .chip-grid {
      display: grid;
      grid-template-columns: 1fr minmax(190px, 230px) 1fr;
      gap: 14px;
      align-items: stretch;
      min-height: 500px;
    }
    .route-column { display: flex; flex-direction: column; gap: 8px; justify-content: center; }
    .route-card {
      position: relative;
      padding: 7px 9px;
      border: 1px solid var(--vscode-panel-border);
      border-radius: 4px;
      background: var(--vscode-editorWidget-background);
      cursor: pointer;
    }
    .route-card strong, .route-card small { display: block; }
    .route-card small { color: var(--vscode-descriptionForeground); }
    .route-card.mio::after, .route-card.emio::before {
      content: "";
      position: absolute;
      top: 50%;
      width: 15px;
      border-top: 2px solid var(--vscode-focusBorder);
    }
    .route-card.mio::after { right: -16px; }
    .route-card.emio::before { left: -16px; }
    .chip {
      align-self: center;
      min-height: 330px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      text-align: center;
      padding: 22px;
      border: 2px solid var(--vscode-focusBorder);
      border-radius: 13px;
      background: linear-gradient(145deg,
        var(--vscode-editorWidget-background), var(--vscode-sideBar-background));
      box-shadow: 0 12px 35px rgba(0,0,0,.22);
    }
    .chip .device { font-size: 23px; font-weight: 800; }
    .chip .core { margin-top: 18px; padding: 12px; border: 1px solid var(--vscode-panel-border); border-radius: 6px; }
    .chip .core strong, .chip .core span { display: block; }
    .chip .banks { margin-top: 15px; display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
    .chip .bank { padding: 7px; background: var(--vscode-textBlockQuote-background); border-radius: 4px; }
    .empty-route { color: var(--vscode-descriptionForeground); text-align: center; }
    .inspector-empty { padding: 40px 14px; color: var(--vscode-descriptionForeground); text-align: center; }
    .field { margin-bottom: 12px; }
    .field > span { display: block; margin-bottom: 4px; color: var(--vscode-descriptionForeground); }
    .switch-line { display: flex; align-items: center; gap: 8px; margin-bottom: 14px; }
    .hint { color: var(--vscode-descriptionForeground); font-size: 12px; }
    .cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; }
    .config-card {
      border: 1px solid var(--vscode-panel-border);
      border-radius: 7px;
      padding: 14px;
      background: var(--vscode-sideBar-background);
    }
    .config-card h3 { margin: 0 0 10px; }
    .clock-value { font-size: 22px; font-weight: 700; margin: 9px 0; }
    .axi-diagram { display: grid; grid-template-columns: 1fr 130px 1fr; gap: 10px; align-items: center; }
    .axi-side { display: flex; flex-direction: column; gap: 8px; }
    .axi-core { padding: 40px 10px; text-align: center; border: 2px solid var(--vscode-focusBorder); border-radius: 8px; font-weight: 800; }
    .axi-port { padding: 9px; border: 1px solid var(--vscode-panel-border); border-radius: 4px; background: var(--vscode-sideBar-background); }
    .output-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; }
    .software-layout { display: grid; grid-template-columns: minmax(320px, 1fr) minmax(420px, 1.4fr); gap: 14px; }
    .action-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .subcards { display: grid; grid-template-columns: repeat(2, minmax(180px, 1fr)); gap: 10px; }
    .application-card { position: relative; }
    .application-card .remove-app { position: absolute; right: 10px; top: 10px; }
    #status {
      position: fixed;
      right: 14px;
      bottom: 12px;
      max-width: 520px;
      padding: 7px 12px;
      color: var(--vscode-statusBar-foreground);
      background: var(--vscode-statusBar-background);
      border-radius: 4px;
      box-shadow: 0 4px 16px rgba(0,0,0,.25);
      white-space: pre-wrap;
      z-index: 30;
    }
    #status.error { background: var(--vscode-statusBarItem-errorBackground); }
    .busy { opacity: .65; pointer-events: none; }
    @media (max-width: 980px) {
      .pin-layout { grid-template-columns: 240px 1fr; }
      .inspector { grid-column: 1 / -1; }
      .chip-grid { grid-template-columns: 1fr 190px 1fr; }
      .software-layout { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <header>
    <span class="brand">${escapeForHtml(title)}</span>
    <span class="subtitle">Zynq-7000 图形配置器</span>
    <select id="device" aria-label="器件"></select>
    <button id="save" class="secondary">保存配置</button>
    <button id="generate">生成 BD / XSA</button>
    <button id="buildSoftware">构建 PS 软件</button>
  </header>
  <nav class="tabs">
    <button class="tab active" data-tab="pinout">引脚与外设</button>
    <button class="tab" data-tab="clock">时钟树</button>
    <button class="tab" data-tab="axi">PS ↔ PL</button>
    <button class="tab" data-tab="software">Platform / BSP / App</button>
    <button class="tab" data-tab="deployment">下载与调试</button>
    <button class="tab" data-tab="output">工程输出</button>
  </nav>
  <div id="issues"></div>

  <section id="page-pinout" class="page active">
    <div class="pin-layout">
      <div class="panel">
        <div class="panel-title">外设树</div>
        <div id="peripheralList" class="panel-body"></div>
      </div>
      <div class="panel">
        <div class="panel-title">器件 / MIO / EMIO 视图</div>
        <div class="chip-canvas"><div class="chip-grid">
          <div id="mioRoutes" class="route-column"></div>
          <div class="chip">
            <div id="chipDevice" class="device"></div>
            <div class="core"><strong>Processing System 7</strong><span>2 × ARM Cortex-A9</span></div>
            <div class="banks"><div class="bank">MIO 0–15<br>Bank 0</div><div class="bank">MIO 16–53<br>Bank 1</div></div>
          </div>
          <div id="emioRoutes" class="route-column"></div>
        </div></div>
      </div>
      <div class="panel inspector">
        <div class="panel-title">外设配置</div>
        <div id="inspector" class="panel-body"></div>
      </div>
    </div>
  </section>

  <section id="page-clock" class="page">
    <div class="panel">
      <div class="panel-title">PL Fabric Clock</div>
      <div id="clockCards" class="panel-body cards"></div>
    </div>
  </section>

  <section id="page-axi" class="page">
    <div class="panel">
      <div class="panel-title">PS 与 PL 接口</div>
      <div class="panel-body axi-diagram">
        <div id="axiMasters" class="axi-side"></div>
        <div class="axi-core">PS7<br><span class="hint">AXI Interconnect</span></div>
        <div id="axiSlaves" class="axi-side"></div>
      </div>
    </div>
  </section>

  <section id="page-software" class="page">
    <div class="software-layout">
      <div class="config-card">
        <h3>Hardware Platform</h3>
        <label class="field"><span>输入 XSA</span><input id="softwareXsa"></label>
        <label class="field"><span>Vitis Unified Workspace</span><input id="softwareWorkspace"></label>
        <label class="field"><span>ELF 输出目录</span><input id="softwareOutput"></label>
        <label class="field"><span>Platform 名称</span><input id="platformName"></label>
        <label class="field"><span>Processor</span><select id="platformProcessor">
          <option value="ps7_cortexa9_0">ps7_cortexa9_0</option>
        </select></label>
        <label class="field"><span>OS</span><select id="platformOs">
          <option value="standalone">standalone</option>
          <option value="freertos10_xilinx">FreeRTOS 10 (freertos10_xilinx)</option>
        </select></label>
        <label class="field"><span>Domain / BSP</span><input id="platformDomain"></label>
        <label class="switch-line"><input id="buildFsbl" type="checkbox">生成 Zynq FSBL</label>
        <label class="field"><span>BSP stdin</span><input id="bspStdin" placeholder="ps7_uart_0 或留空"></label>
        <label class="field"><span>BSP stdout</span><input id="bspStdout" placeholder="ps7_uart_0 或留空"></label>
        <label class="field"><span>BSP libraries（逗号分隔）</span><input id="bspLibraries"></label>
        <p class="hint">通过 <code>vitis -s</code> 重建 workspace；API 兼容 2024.2/2025.2 的 Unified CLI。</p>
      </div>
      <div>
        <div id="freertosConfig" class="config-card">
          <h3>FreeRTOS Kernel / BSP</h3>
          <div class="subcards">
            <label class="field"><span>Tick rate / Hz</span><input id="frTickRate" type="number"></label>
            <label class="field"><span>Max priorities</span><input id="frMaxPriorities" type="number"></label>
            <label class="field"><span>Minimal stack size</span><input id="frMinimalStack" type="number"></label>
            <label class="field"><span>Total heap size / bytes</span><input id="frHeap" type="number"></label>
            <label class="field"><span>Max task name length</span><input id="frMaxName" type="number"></label>
            <label class="field"><span>Stack overflow check</span><select id="frStackCheck">
              <option value="0">0 / off</option><option value="1">1 / basic</option><option value="2">2 / full</option>
            </select></label>
            <label class="field"><span>Timer queue length</span><input id="frTimerQueue" type="number"></label>
            <label class="field"><span>Timer task priority</span><input id="frTimerPriority"></label>
            <label class="field"><span>Timer task stack depth</span><input id="frTimerStack"></label>
          </div>
          <div class="cards" style="margin-top:10px">
            <label class="switch-line"><input id="frPreemption" type="checkbox">Preemption</label>
            <label class="switch-line"><input id="frTimeSlicing" type="checkbox">Time slicing</label>
            <label class="switch-line"><input id="frMutexes" type="checkbox">Mutexes</label>
            <label class="switch-line"><input id="frRecursiveMutexes" type="checkbox">Recursive mutexes</label>
            <label class="switch-line"><input id="frCountingSemaphores" type="checkbox">Counting semaphores</label>
            <label class="switch-line"><input id="frAsserts" type="checkbox">configASSERT</label>
            <label class="switch-line"><input id="frTimers" type="checkbox">Software timers</label>
            <label class="switch-line"><input id="frMallocHook" type="checkbox">Malloc failed hook</label>
          </div>
        </div>
        <div class="config-card">
          <h3>Applications</h3>
          <p class="hint">每个应用可选择 Vitis 模板、源码目录和 Debug/Release 配置。</p>
          <button id="addApplication" class="secondary">＋ 添加 Application</button>
        </div>
        <div id="applicationCards" class="cards" style="margin-top: 12px"></div>
      </div>
    </div>
  </section>

  <section id="page-deployment" class="page">
    <div class="software-layout">
      <div>
        <div class="config-card">
          <h3>JTAG / hw_server</h3>
          <label class="field"><span>Server URL</span><input id="hwServerUrl"></label>
          <label class="switch-line"><input id="autoStartHwServer" type="checkbox">需要时自动启动本机 hw_server</label>
          <label class="field"><span>FPGA target filter</span><input id="deviceTargetFilter"></label>
          <label class="field"><span>Cortex-A9 target filter</span><input id="processorTargetFilter"></label>
          <button id="listTargets" class="secondary">扫描 Targets</button>
        </div>
        <div class="config-card" style="margin-top:12px">
          <h3>下载文件</h3>
          <label class="field"><span>Bitstream</span><input id="deployBitstream"></label>
          <label class="field"><span>XSA</span><input id="deployXsa"></label>
          <label class="field"><span>FSBL ELF</span><input id="deployFsbl"></label>
          <label class="field"><span>Application ELF</span><input id="deployApplication"></label>
          <label class="field"><span>BOOT.BIN</span><input id="deployBootImage"></label>
        </div>
      </div>
      <div>
        <div class="config-card">
          <h3>QSPI Flash</h3>
          <label class="field"><span>Flash type</span><select id="flashType">
            <option>qspi-x4-single</option><option>qspi-x1-single</option>
            <option>qspi-x2-single</option><option>qspi-x8-dual_parallel</option>
            <option>qspi-x4-dual_stacked</option><option>qspi-x1-dual_stacked</option>
            <option>qspi-x2-dual_stacked</option>
          </select></label>
          <label class="field"><span>Offset</span><input id="flashOffset"></label>
          <label class="field"><span>Target name（可留空）</span><input id="flashTargetName"></label>
          <label class="switch-line"><input id="flashVerify" type="checkbox">烧录后 verify</label>
          <label class="switch-line"><input id="flashBlankCheck" type="checkbox">烧录前 blank check</label>
          <label class="switch-line"><input id="flashEraseAll" type="checkbox">擦除整片 QSPI</label>
        </div>
        <div class="config-card" style="margin-top:12px">
          <h3>运行 / XSDB Debug</h3>
          <label class="switch-line"><input id="debugResetSystem" type="checkbox">System reset</label>
          <label class="switch-line"><input id="debugProgramBitstream" type="checkbox">Program bitstream</label>
          <label class="switch-line"><input id="debugInitializePs" type="checkbox">从 XSA 初始化 PS7</label>
          <label class="switch-line"><input id="debugDownloadElf" type="checkbox">Download ELF</label>
          <label class="field"><span>断点符号（可留空）</span><input id="debugStopAt"></label>
          <label class="switch-line"><input id="debugRunAfterDownload" type="checkbox">调试准备后立即 continue</label>
          <div class="action-row">
            <button id="programBitstream">下载 Bitstream</button>
            <button id="programFlash">烧录 QSPI</button>
            <button id="runApplication">下载并运行</button>
            <button id="debugApplication">打开 XSDB 调试终端</button>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section id="page-output" class="page">
    <div class="output-grid">
      <div class="config-card">
        <h3>器件与设计</h3>
        <label class="field"><span>Vivado Part</span><select id="part"></select></label>
        <label class="field"><span>Block Design 名称</span><input id="designName"></label>
        <label class="field"><span>输出目录</span><input id="outputDirectory"></label>
      </div>
      <div class="config-card">
        <h3>生成内容</h3>
        <p><code>ps7-properties.tcl</code>：可嵌入现有 RTL/BD 流程的 PS7 属性。</p>
        <p><code>system.tcl</code>：可复现的 Block Design。</p>
        <p><code>&lt;design&gt;.xsa</code>：供 Vitis Unified Python API 使用的硬件平台。</p>
        <p><code>fsbl.elf</code> 与 <code>&lt;application&gt;.elf</code>：独立 ZYNQMX 软件构建输出。</p>
        <p id="configPath" class="hint"></p>
      </div>
    </div>
  </section>
  <div id="status">正在载入…</div>

  <script nonce="${nonce}">
    const vscode = acquireVsCodeApi();
    let state = { config: null, devices: {}, peripherals: {}, configPath: "" };
    let selectedPeripheral = "uart0";
    let busy = false;
    const byId = (id) => document.getElementById(id);
    const esc = (value) => String(value ?? "")
      .replaceAll("&", "&amp;").replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

    function setStatus(text, error) {
      byId("status").textContent = text;
      byId("status").classList.toggle("error", Boolean(error));
    }

    function setBusy(value) {
      busy = value;
      document.body.classList.toggle("busy", value);
    }

    function currentDevice() {
      return state.devices[state.config.device];
    }

    function enabledEntries() {
      return Object.entries(state.peripherals).filter(([key]) => state.config.peripherals[key].enabled);
    }

    function collectIssues() {
      const issues = [];
      const ranges = [];
      enabledEntries().forEach(([key, item]) => {
        const value = state.config.peripherals[key].route;
        const match = String(value).match(/^MIO\\s+(\\d+)\\s+\\.\\.\\s+(\\d+)$/);
        if (!match) return;
        const range = { start: Number(match[1]), end: Number(match[2]), label: item.label, route: value };
        ranges.forEach((other) => {
          if (range.start <= other.end && range.end >= other.start) {
            issues.push(item.label + " (" + value + ") 与 " + other.label + " (" + other.route + ") 冲突");
          }
        });
        ranges.push(range);
      });
      if (Object.values(state.config.axi).some(Boolean) && !state.config.clocks[0].enabled) {
        issues.push("PS-PL AXI/IRQ 需要启用 FCLK0");
      }
      return issues;
    }

    function renderIssues() {
      const issues = collectIssues();
      byId("issues").textContent = issues.length ? "配置冲突：\\n• " + issues.join("\\n• ") : "";
      byId("issues").classList.toggle("show", issues.length > 0);
      return issues;
    }

    function render() {
      if (!state.config) return;
      byId("device").innerHTML = Object.entries(state.devices).map(([key, device]) =>
        '<option value="' + esc(key) + '"' + (key === state.config.device ? " selected" : "") +
        '>' + esc(device.label) + '</option>'
      ).join("");
      const device = currentDevice();
      byId("part").innerHTML = device.parts.map((part) =>
        '<option value="' + esc(part) + '"' + (part === state.config.part ? " selected" : "") +
        '>' + esc(part) + '</option>'
      ).join("");
      byId("designName").value = state.config.designName;
      byId("outputDirectory").value = state.config.outputDirectory;
      byId("configPath").textContent = "配置文件：" + state.configPath;
      byId("chipDevice").textContent = device.label;
      renderPeripheralList();
      renderRoutes();
      renderInspector();
      renderClocks();
      renderAxi();
      renderSoftware();
      renderDeployment();
      renderIssues();
    }

    function renderPeripheralList() {
      const groups = {};
      Object.entries(state.peripherals).forEach(([key, item]) => {
        (groups[item.group] ||= []).push([key, item]);
      });
      byId("peripheralList").innerHTML = Object.entries(groups).map(([group, entries]) =>
        '<div class="group-title">' + esc(group) + '</div>' +
        entries.map(([key, item]) => {
          const config = state.config.peripherals[key];
          return '<div class="peripheral-row ' + (config.enabled ? "enabled " : "") +
            (selectedPeripheral === key ? "selected" : "") + '" data-select="' + key + '">' +
            '<span class="dot"></span><span><strong>' + esc(item.label) + '</strong>' +
            '<span class="route">' + esc(config.enabled ? config.route : "Disabled") + '</span></span>' +
            '<input type="checkbox" data-toggle="' + key + '"' + (config.enabled ? " checked" : "") + '>' +
            '</div>';
        }).join("")
      ).join("");
    }

    function routeCard(key, item, kind) {
      const config = state.config.peripherals[key];
      return '<div class="route-card ' + kind + '" data-select="' + key + '">' +
        '<strong>' + esc(item.label) + '</strong><small>' + esc(config.route) + '</small></div>';
    }

    function renderRoutes() {
      const mio = [];
      const emio = [];
      enabledEntries().forEach(([key, item]) => {
        const route = state.config.peripherals[key].route;
        if (route === "EMIO") emio.push(routeCard(key, item, "emio"));
        else if (route.startsWith("MIO")) mio.push(routeCard(key, item, "mio"));
      });
      byId("mioRoutes").innerHTML = mio.join("") || '<div class="empty-route">没有启用 MIO 外设</div>';
      byId("emioRoutes").innerHTML = emio.join("") || '<div class="empty-route">没有启用 EMIO 外设</div>';
    }

    function renderInspector() {
      const item = state.peripherals[selectedPeripheral];
      const config = state.config.peripherals[selectedPeripheral];
      if (!item || !config) {
        byId("inspector").innerHTML = '<div class="inspector-empty">选择一个外设以配置。</div>';
        return;
      }
      const routes = item.routes.map((route) =>
        '<option value="' + esc(route.value) + '"' + (route.value === config.route ? " selected" : "") +
        '>' + esc(route.label) + '</option>'
      ).join("");
      const fields = item.fields.map((field) => {
        const value = config.params[field.key];
        let input;
        if (field.type === "select") {
          input = '<select data-param="' + esc(field.key) + '">' + field.options.map((option) =>
            '<option value="' + esc(option) + '"' + (String(option) === String(value) ? " selected" : "") +
            '>' + esc(option) + '</option>'
          ).join("") + '</select>';
        } else {
          input = '<input type="number" min="' + field.min + '" max="' + field.max +
            '" value="' + esc(value) + '" data-param="' + esc(field.key) + '">';
        }
        return '<label class="field"><span>' + esc(field.label) + '</span>' + input + '</label>';
      }).join("");
      byId("inspector").innerHTML =
        '<h2>' + esc(item.label) + '</h2><p class="hint">' + esc(item.description) + '</p>' +
        '<label class="switch-line"><input type="checkbox" data-inspector-enabled' +
        (config.enabled ? " checked" : "") + '>启用此外设</label>' +
        '<label class="field"><span>路由</span><select data-route' +
        (config.enabled ? "" : " disabled") + '>' + routes + '</select></label>' + fields;
    }

    function renderClocks() {
      byId("clockCards").innerHTML = state.config.clocks.map((clock, index) =>
        '<div class="config-card"><h3>FCLK' + index + '</h3>' +
        '<label class="switch-line"><input type="checkbox" data-clock-enable="' + index + '"' +
        (clock.enabled ? " checked" : "") + '>输出到 PL</label>' +
        '<div class="clock-value">' + esc(clock.frequencyMHz) + ' MHz</div>' +
        '<label class="field"><span>目标频率 / MHz</span><input type="number" min="0.1" max="250" step="0.1"' +
        ' value="' + esc(clock.frequencyMHz) + '" data-clock-frequency="' + index + '"></label></div>'
      ).join("");
    }

    const axiDefinitions = [
      ["mGp0", "M_AXI_GP0", "PS 主端口 → PL"],
      ["mGp1", "M_AXI_GP1", "PS 主端口 → PL"],
      ["sGp0", "S_AXI_GP0", "PL 主端口 → PS"],
      ["sGp1", "S_AXI_GP1", "PL 主端口 → PS"],
      ["sHp0", "S_AXI_HP0", "高性能 PL → DDR"],
      ["sHp1", "S_AXI_HP1", "高性能 PL → DDR"],
      ["sHp2", "S_AXI_HP2", "高性能 PL → DDR"],
      ["sHp3", "S_AXI_HP3", "高性能 PL → DDR"],
      ["sAcp", "S_AXI_ACP", "CPU cache-coherent"],
      ["irqF2p", "IRQ_F2P", "PL 中断 → PS"]
    ];

    function renderAxi() {
      const make = ([key, label, description]) =>
        '<label class="axi-port"><input type="checkbox" data-axi="' + key + '"' +
        (state.config.axi[key] ? " checked" : "") + '> <strong>' + label +
        '</strong><br><span class="hint">' + description + '</span></label>';
      byId("axiMasters").innerHTML = axiDefinitions.slice(0, 2).map(make).join("");
      byId("axiSlaves").innerHTML = axiDefinitions.slice(2).map(make).join("");
    }

    function renderSoftware() {
      const software = state.config.software;
      byId("softwareXsa").value = software.xsa;
      byId("softwareWorkspace").value = software.workspace;
      byId("softwareOutput").value = software.outputDirectory;
      byId("platformName").value = software.platform.name;
      byId("platformProcessor").value = software.platform.processor;
      byId("platformOs").value = software.platform.os;
      byId("platformDomain").value = software.platform.domain;
      byId("buildFsbl").checked = software.platform.buildFsbl;
      byId("bspStdin").value = software.platform.bsp.stdin;
      byId("bspStdout").value = software.platform.bsp.stdout;
      byId("bspLibraries").value = software.platform.bsp.libraries.join(", ");
      const freertos = software.platform.freertos;
      byId("freertosConfig").style.display =
        software.platform.os === "freertos10_xilinx" ? "block" : "none";
      byId("frTickRate").value = freertos.tickRateHz;
      byId("frMaxPriorities").value = freertos.maxPriorities;
      byId("frMinimalStack").value = freertos.minimalStackSize;
      byId("frHeap").value = freertos.totalHeapSize;
      byId("frMaxName").value = freertos.maxTaskNameLength;
      byId("frStackCheck").value = freertos.stackOverflowCheck;
      byId("frTimerQueue").value = freertos.timerQueueLength;
      byId("frTimerPriority").value = freertos.timerTaskPriority;
      byId("frTimerStack").value = freertos.timerTaskStackDepth;
      byId("frPreemption").checked = freertos.usePreemption;
      byId("frTimeSlicing").checked = freertos.useTimeSlicing;
      byId("frMutexes").checked = freertos.useMutexes;
      byId("frRecursiveMutexes").checked = freertos.useRecursiveMutexes;
      byId("frCountingSemaphores").checked = freertos.useCountingSemaphores;
      byId("frAsserts").checked = freertos.useAsserts;
      byId("frTimers").checked = freertos.useTimers;
      byId("frMallocHook").checked = freertos.useMallocFailedHook;
      byId("applicationCards").innerHTML = software.applications.map((application, index) =>
        '<div class="config-card application-card">' +
          '<button class="secondary remove-app" data-remove-app="' + index + '" title="删除 Application">×</button>' +
          '<h3>Application ' + (index + 1) + '</h3>' +
          '<label class="field"><span>名称</span><input data-app-index="' + index +
            '" data-app-field="name" value="' + esc(application.name) + '"></label>' +
          '<label class="field"><span>Vitis 模板</span><select data-app-index="' + index +
            '" data-app-field="template">' +
            ["Empty Application(C)", "Hello World", "Peripheral Tests", "FreeRTOS Hello World"].map((template) =>
              '<option value="' + esc(template) + '"' +
              (template === application.template ? " selected" : "") + '>' + esc(template) + '</option>'
            ).join("") + '</select></label>' +
          '<label class="field"><span>源码目录（模板源码可留空）</span><input data-app-index="' + index +
            '" data-app-field="sources" value="' + esc(application.sources) + '"></label>' +
          '<label class="field"><span>构建配置</span><select data-app-index="' + index +
            '" data-app-field="buildConfiguration">' +
            '<option value="release"' + (application.buildConfiguration === "release" ? " selected" : "") +
              '>Release</option>' +
            '<option value="debug"' + (application.buildConfiguration === "debug" ? " selected" : "") +
              '>Debug</option></select></label>' +
        '</div>'
      ).join("");
    }

    function renderDeployment() {
      const deployment = state.config.deployment;
      byId("hwServerUrl").value = deployment.hwServerUrl;
      byId("autoStartHwServer").checked = deployment.autoStartHwServer;
      byId("deviceTargetFilter").value = deployment.targetFilters.device;
      byId("processorTargetFilter").value = deployment.targetFilters.processor;
      byId("deployBitstream").value = deployment.bitstream;
      byId("deployXsa").value = deployment.xsa;
      byId("deployFsbl").value = deployment.fsbl;
      byId("deployApplication").value = deployment.application;
      byId("deployBootImage").value = deployment.bootImage;
      byId("flashType").value = deployment.flash.type;
      byId("flashOffset").value = deployment.flash.offset;
      byId("flashTargetName").value = deployment.flash.targetName;
      byId("flashVerify").checked = deployment.flash.verify;
      byId("flashBlankCheck").checked = deployment.flash.blankCheck;
      byId("flashEraseAll").checked = deployment.flash.eraseAll;
      byId("debugResetSystem").checked = deployment.debug.resetSystem;
      byId("debugProgramBitstream").checked = deployment.debug.programBitstream;
      byId("debugInitializePs").checked = deployment.debug.initializePs;
      byId("debugDownloadElf").checked = deployment.debug.downloadElf;
      byId("debugStopAt").value = deployment.debug.stopAt;
      byId("debugRunAfterDownload").checked = deployment.debug.runAfterDownload;
    }

    function syncOutput() {
      state.config.part = byId("part").value;
      state.config.designName = byId("designName").value.trim();
      state.config.outputDirectory = byId("outputDirectory").value.trim();
      state.config.software.xsa = byId("softwareXsa").value.trim();
      state.config.software.workspace = byId("softwareWorkspace").value.trim();
      state.config.software.outputDirectory = byId("softwareOutput").value.trim();
      state.config.software.platform.name = byId("platformName").value.trim();
      state.config.software.platform.processor = byId("platformProcessor").value;
      state.config.software.platform.os = byId("platformOs").value;
      state.config.software.platform.domain = byId("platformDomain").value.trim();
      state.config.software.platform.buildFsbl = byId("buildFsbl").checked;
      state.config.software.platform.bsp.stdin = byId("bspStdin").value.trim();
      state.config.software.platform.bsp.stdout = byId("bspStdout").value.trim();
      state.config.software.platform.bsp.libraries = byId("bspLibraries").value
        .split(",").map((value) => value.trim()).filter(Boolean);
      const freertos = state.config.software.platform.freertos;
      freertos.tickRateHz = Number(byId("frTickRate").value);
      freertos.maxPriorities = Number(byId("frMaxPriorities").value);
      freertos.minimalStackSize = Number(byId("frMinimalStack").value);
      freertos.totalHeapSize = Number(byId("frHeap").value);
      freertos.maxTaskNameLength = Number(byId("frMaxName").value);
      freertos.stackOverflowCheck = Number(byId("frStackCheck").value);
      freertos.timerQueueLength = Number(byId("frTimerQueue").value);
      freertos.timerTaskPriority = byId("frTimerPriority").value.trim();
      freertos.timerTaskStackDepth = byId("frTimerStack").value.trim();
      freertos.usePreemption = byId("frPreemption").checked;
      freertos.useTimeSlicing = byId("frTimeSlicing").checked;
      freertos.useMutexes = byId("frMutexes").checked;
      freertos.useRecursiveMutexes = byId("frRecursiveMutexes").checked;
      freertos.useCountingSemaphores = byId("frCountingSemaphores").checked;
      freertos.useAsserts = byId("frAsserts").checked;
      freertos.useTimers = byId("frTimers").checked;
      freertos.useMallocFailedHook = byId("frMallocHook").checked;
      const deployment = state.config.deployment;
      deployment.hwServerUrl = byId("hwServerUrl").value.trim();
      deployment.autoStartHwServer = byId("autoStartHwServer").checked;
      deployment.targetFilters.device = byId("deviceTargetFilter").value.trim();
      deployment.targetFilters.processor = byId("processorTargetFilter").value.trim();
      deployment.bitstream = byId("deployBitstream").value.trim();
      deployment.xsa = byId("deployXsa").value.trim();
      deployment.fsbl = byId("deployFsbl").value.trim();
      deployment.application = byId("deployApplication").value.trim();
      deployment.bootImage = byId("deployBootImage").value.trim();
      deployment.flash.type = byId("flashType").value;
      deployment.flash.offset = byId("flashOffset").value.trim();
      deployment.flash.targetName = byId("flashTargetName").value.trim();
      deployment.flash.verify = byId("flashVerify").checked;
      deployment.flash.blankCheck = byId("flashBlankCheck").checked;
      deployment.flash.eraseAll = byId("flashEraseAll").checked;
      deployment.debug.resetSystem = byId("debugResetSystem").checked;
      deployment.debug.programBitstream = byId("debugProgramBitstream").checked;
      deployment.debug.initializePs = byId("debugInitializePs").checked;
      deployment.debug.downloadElf = byId("debugDownloadElf").checked;
      deployment.debug.stopAt = byId("debugStopAt").value.trim();
      deployment.debug.runAfterDownload = byId("debugRunAfterDownload").checked;
    }

    function submit(command) {
      syncOutput();
      const issues = renderIssues();
      if (issues.length) {
        setStatus("请先解决配置冲突。", true);
        return;
      }
      vscode.postMessage({ command, config: state.config });
    }

    document.addEventListener("click", (event) => {
      if (busy) return;
      const tab = event.target.closest("[data-tab]");
      if (tab) {
        document.querySelectorAll(".tab").forEach((element) => element.classList.toggle("active", element === tab));
        document.querySelectorAll(".page").forEach((element) =>
          element.classList.toggle("active", element.id === "page-" + tab.dataset.tab));
        return;
      }
      const select = event.target.closest("[data-select]");
      if (select) {
        selectedPeripheral = select.dataset.select;
        renderPeripheralList();
        renderInspector();
        return;
      }
      const removeApplication = event.target.closest("[data-remove-app]");
      if (removeApplication) {
        if (state.config.software.applications.length === 1) {
          setStatus("至少保留一个 Application。", true);
          return;
        }
        state.config.software.applications.splice(Number(removeApplication.dataset.removeApp), 1);
        renderSoftware();
      }
    });

    document.addEventListener("change", (event) => {
      if (!state.config) return;
      const target = event.target;
      if (target.id === "device") {
        state.config.device = target.value;
        state.config.part = state.devices[target.value].parts[0];
        render();
      } else if (target.dataset.toggle) {
        state.config.peripherals[target.dataset.toggle].enabled = target.checked;
        selectedPeripheral = target.dataset.toggle;
        render();
      } else if (target.dataset.inspectorEnabled !== undefined) {
        state.config.peripherals[selectedPeripheral].enabled = target.checked;
        render();
      } else if (target.dataset.route !== undefined) {
        state.config.peripherals[selectedPeripheral].route = target.value;
        render();
      } else if (target.dataset.param) {
        const item = state.peripherals[selectedPeripheral];
        const field = item.fields.find((entry) => entry.key === target.dataset.param);
        state.config.peripherals[selectedPeripheral].params[field.key] =
          field.type === "number" || field.options?.some((option) => typeof option === "number")
            ? Number(target.value)
            : target.value;
        renderIssues();
      } else if (target.dataset.clockEnable !== undefined) {
        state.config.clocks[Number(target.dataset.clockEnable)].enabled = target.checked;
        renderClocks();
        renderIssues();
      } else if (target.dataset.clockFrequency !== undefined) {
        state.config.clocks[Number(target.dataset.clockFrequency)].frequencyMHz = Number(target.value);
        renderClocks();
      } else if (target.dataset.axi) {
        state.config.axi[target.dataset.axi] = target.checked;
        renderAxi();
        renderIssues();
      } else if (target.id === "platformOs") {
        state.config.software.platform.os = target.value;
        if (target.value === "freertos10_xilinx" &&
            state.config.software.platform.domain === "standalone_domain") {
          state.config.software.platform.domain = "freertos_domain";
        }
        renderSoftware();
      } else if (target.dataset.appIndex !== undefined) {
        const application = state.config.software.applications[Number(target.dataset.appIndex)];
        application[target.dataset.appField] = target.value;
      }
    });

    byId("addApplication").addEventListener("click", () => {
      state.config.software.applications.push({
        name: "zynq_app_" + state.config.software.applications.length,
        template: "Empty Application(C)",
        sources: "ps/src",
        buildConfiguration: "release"
      });
      renderSoftware();
    });
    byId("save").addEventListener("click", () => submit("save"));
    byId("generate").addEventListener("click", () => submit("generate"));
    byId("buildSoftware").addEventListener("click", () => submit("buildSoftware"));
    byId("listTargets").addEventListener("click", () => submit("listTargets"));
    byId("programBitstream").addEventListener("click", () => submit("programBitstream"));
    byId("programFlash").addEventListener("click", () => submit("programFlash"));
    byId("runApplication").addEventListener("click", () => submit("runApplication"));
    byId("debugApplication").addEventListener("click", () => submit("debugApplication"));
    window.addEventListener("message", (event) => {
      const message = event.data;
      if (message.command === "state") {
        state = {
          config: message.config,
          devices: message.devices,
          peripherals: message.peripherals,
          configPath: message.configPath
        };
        render();
        setStatus("就绪");
      } else if (message.command === "status") {
        setStatus(message.text, message.error);
      } else if (message.command === "busy") {
        setBusy(message.value);
      }
    });
    vscode.postMessage({ command: "ready" });
  </script>
</body>
</html>`;
}

function escapeForHtml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function makeNonce() {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < 32; i += 1) result += alphabet[Math.floor(Math.random() * alphabet.length)];
  return result;
}

module.exports = { getDesignerHtml };
