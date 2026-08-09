"use strict";

const fs = require("fs");
const path = require("path");
const {
  DEVICES,
  PERIPHERALS,
  defaultPeripheralState,
  defaultPeripherals,
  mioRange
} = require("./catalog");

const DEFAULT_MANIFEST = "zynqmx.json";
const SOFTWARE_OSES = Object.freeze(["standalone", "freertos10_xilinx"]);
const APPLICATION_TEMPLATES = Object.freeze([
  "Empty Application(C)",
  "Hello World",
  "Peripheral Tests",
  "FreeRTOS Hello World"
]);
const FLASH_TYPES = Object.freeze([
  "qspi-x4-single",
  "qspi-x1-single",
  "qspi-x2-single",
  "qspi-x8-dual_parallel",
  "qspi-x4-dual_stacked",
  "qspi-x1-dual_stacked",
  "qspi-x2-dual_stacked"
]);

function defaultFreertosConfig() {
  return {
    tickRateHz: 100,
    maxPriorities: 8,
    minimalStackSize: 200,
    totalHeapSize: 65536,
    maxTaskNameLength: 10,
    usePreemption: true,
    useTimeSlicing: true,
    useMutexes: true,
    useRecursiveMutexes: true,
    useCountingSemaphores: true,
    stackOverflowCheck: 2,
    useAsserts: true,
    useTimers: true,
    timerQueueLength: 10,
    timerTaskPriority: "configMAX_PRIORITIES-1",
    timerTaskStackDepth: "configMINIMAL_STACK_SIZE",
    useMallocFailedHook: true
  };
}

function defaultSoftwareConfig(outputDirectory = "zynqmx/generated", designName = "system") {
  return {
    xsa: `${outputDirectory}/${designName}.xsa`,
    workspace: "zynqmx/software",
    outputDirectory: "zynqmx/software/output",
    platform: {
      name: "zynq_platform",
      processor: "ps7_cortexa9_0",
      os: "standalone",
      domain: "standalone_domain",
      buildFsbl: true,
      bsp: {
        stdin: "",
        stdout: "",
        libraries: []
      },
      freertos: defaultFreertosConfig()
    },
    applications: [
      {
        name: "zynq_app",
        template: "Empty Application(C)",
        sources: "ps/src",
        buildConfiguration: "release"
      }
    ]
  };
}

function defaultDeploymentConfig(outputDirectory = "zynqmx/generated", designName = "system") {
  return {
    hwServerUrl: "tcp:localhost:3121",
    autoStartHwServer: true,
    bitstream: `build/hw/${designName}.bit`,
    xsa: `${outputDirectory}/${designName}.xsa`,
    fsbl: "zynqmx/software/output/fsbl.elf",
    application: "zynqmx/software/output/zynq_app.elf",
    bootImage: "build/hw/BOOT.BIN",
    targetFilters: {
      device: "name =~ \"xc7z*\"",
      processor: "name =~ \"*Cortex-A9*#0\""
    },
    flash: {
      type: "qspi-x4-single",
      offset: "0x0",
      verify: true,
      blankCheck: false,
      eraseAll: false,
      targetName: ""
    },
    debug: {
      resetSystem: true,
      programBitstream: true,
      initializePs: true,
      downloadElf: true,
      stopAt: "main",
      runAfterDownload: false
    }
  };
}

function defaultConfig() {
  const outputDirectory = "zynqmx/generated";
  const designName = "system";
  return {
    schemaVersion: 1,
    device: "xc7z020",
    part: DEVICES.xc7z020.parts[0],
    designName,
    outputDirectory,
    clocks: [
      { enabled: true, frequencyMHz: 100 },
      { enabled: false, frequencyMHz: 100 },
      { enabled: false, frequencyMHz: 50 },
      { enabled: false, frequencyMHz: 50 }
    ],
    axi: {
      mGp0: true,
      mGp1: false,
      sGp0: false,
      sGp1: false,
      sHp0: false,
      sHp1: false,
      sHp2: false,
      sHp3: false,
      sAcp: false,
      irqF2p: false
    },
    peripherals: defaultPeripherals(),
    software: defaultSoftwareConfig(outputDirectory, designName),
    deployment: defaultDeploymentConfig(outputDirectory, designName)
  };
}

function normalizeBoolean(value, fallback) {
  return value === undefined ? fallback : value === true;
}

function normalizeConfig(input) {
  const source = input && typeof input === "object" ? input : {};
  const defaults = defaultConfig();
  const device = DEVICES[source.device] ? source.device : defaults.device;
  const peripherals = {};
  for (const [key, item] of Object.entries(PERIPHERALS)) {
    const state = source.peripherals?.[key] || {};
    const itemDefaults = defaultPeripheralState(item);
    peripherals[key] = {
      ...itemDefaults,
      ...state,
      enabled: state.enabled === true,
      params: { ...itemDefaults.params, ...(state.params || {}) }
    };
  }
  const clocks = defaults.clocks.map((clock, index) => ({
    ...clock,
    ...(source.clocks?.[index] || {}),
    enabled: source.clocks?.[index]?.enabled ?? clock.enabled,
    frequencyMHz: Number(source.clocks?.[index]?.frequencyMHz ?? clock.frequencyMHz)
  }));

  const softwareSource = source.software || {};
  const platformSource = softwareSource.platform || {};
  const bspSource = platformSource.bsp || {};
  const freertosSource = platformSource.freertos || {};
  const applicationSources = Array.isArray(softwareSource.applications)
    ? softwareSource.applications
    : defaults.software.applications;
  const applications = applicationSources.map((application, index) => ({
    ...defaults.software.applications[0],
    ...application,
    name: String(application?.name || `zynq_app_${index}`),
    template: String(application?.template || "Empty Application(C)"),
    sources: String(application?.sources ?? "ps/src"),
    buildConfiguration: String(application?.buildConfiguration || "release").toLowerCase()
  }));

  const deploymentSource = source.deployment || {};
  const filtersSource = deploymentSource.targetFilters || {};
  const flashSource = deploymentSource.flash || {};
  const debugSource = deploymentSource.debug || {};
  return {
    ...defaults,
    ...source,
    schemaVersion: 1,
    device,
    part: String(source.part || DEVICES[device].parts[0]),
    designName: String(source.designName || defaults.designName),
    outputDirectory: String(source.outputDirectory || defaults.outputDirectory),
    clocks,
    axi: { ...defaults.axi, ...(source.axi || {}) },
    peripherals,
    software: {
      ...defaults.software,
      ...softwareSource,
      xsa: String(softwareSource.xsa || defaults.software.xsa),
      workspace: String(softwareSource.workspace || defaults.software.workspace),
      outputDirectory: String(softwareSource.outputDirectory || defaults.software.outputDirectory),
      platform: {
        ...defaults.software.platform,
        ...platformSource,
        name: String(platformSource.name || defaults.software.platform.name),
        processor: String(platformSource.processor || defaults.software.platform.processor),
        os: String(platformSource.os || defaults.software.platform.os),
        domain: String(platformSource.domain || defaults.software.platform.domain),
        buildFsbl: normalizeBoolean(
          platformSource.buildFsbl,
          defaults.software.platform.buildFsbl
        ),
        bsp: {
          ...defaults.software.platform.bsp,
          ...bspSource,
          stdin: String(bspSource.stdin ?? defaults.software.platform.bsp.stdin),
          stdout: String(bspSource.stdout ?? defaults.software.platform.bsp.stdout),
          libraries: Array.isArray(bspSource.libraries)
            ? bspSource.libraries.map(String)
            : []
        },
        freertos: Object.fromEntries(
          Object.entries(defaults.software.platform.freertos).map(([key, fallback]) => {
            const value = freertosSource[key];
            if (typeof fallback === "boolean") return [key, normalizeBoolean(value, fallback)];
            if (typeof fallback === "number") return [key, Number(value ?? fallback)];
            return [key, String(value ?? fallback)];
          })
        )
      },
      applications
    },
    deployment: {
      ...defaults.deployment,
      ...deploymentSource,
      hwServerUrl: String(deploymentSource.hwServerUrl || defaults.deployment.hwServerUrl),
      autoStartHwServer: normalizeBoolean(
        deploymentSource.autoStartHwServer,
        defaults.deployment.autoStartHwServer
      ),
      bitstream: String(deploymentSource.bitstream || defaults.deployment.bitstream),
      xsa: String(deploymentSource.xsa || softwareSource.xsa || defaults.deployment.xsa),
      fsbl: String(deploymentSource.fsbl || defaults.deployment.fsbl),
      application: String(deploymentSource.application || defaults.deployment.application),
      bootImage: String(deploymentSource.bootImage || defaults.deployment.bootImage),
      targetFilters: {
        device: String(filtersSource.device || defaults.deployment.targetFilters.device),
        processor: String(filtersSource.processor || defaults.deployment.targetFilters.processor)
      },
      flash: {
        ...defaults.deployment.flash,
        ...flashSource,
        type: String(flashSource.type || defaults.deployment.flash.type),
        offset: String(flashSource.offset ?? defaults.deployment.flash.offset),
        verify: normalizeBoolean(flashSource.verify, defaults.deployment.flash.verify),
        blankCheck: normalizeBoolean(
          flashSource.blankCheck,
          defaults.deployment.flash.blankCheck
        ),
        eraseAll: normalizeBoolean(flashSource.eraseAll, defaults.deployment.flash.eraseAll),
        targetName: String(flashSource.targetName ?? defaults.deployment.flash.targetName)
      },
      debug: Object.fromEntries(
        Object.entries(defaults.deployment.debug).map(([key, fallback]) => {
          const value = debugSource[key];
          return [
            key,
            typeof fallback === "boolean"
              ? normalizeBoolean(value, fallback)
              : String(value ?? fallback)
          ];
        })
      )
    }
  };
}

function validateConfig(input) {
  const config = normalizeConfig(input);
  const errors = [];
  if (!DEVICES[config.device]) errors.push(`不支持器件 ${config.device}`);
  if (!/^xc7z/i.test(config.part)) errors.push("part 必须是 Zynq-7000 xc7z* 器件");
  if (!config.part.toLowerCase().startsWith(config.device)) {
    errors.push(`part ${config.part} 与器件 ${config.device} 不匹配`);
  }
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(config.designName)) {
    errors.push("designName 必须是合法 HDL 标识符");
  }
  if (!config.outputDirectory.trim()) errors.push("outputDirectory 不能为空");
  config.clocks.forEach((clock, index) => {
    if (!Number.isFinite(clock.frequencyMHz) || clock.frequencyMHz < 0.1 || clock.frequencyMHz > 250) {
      errors.push(`FCLK${index} 频率必须在 0.1..250 MHz`);
    }
  });
  if (Object.values(config.axi).some(Boolean) && !config.clocks[0].enabled) {
    errors.push("启用 PS-PL AXI/IRQ 时必须启用 FCLK0");
  }

  const usedMio = [];
  for (const [key, item] of Object.entries(PERIPHERALS)) {
    const state = config.peripherals[key];
    if (!state.enabled) continue;
    if (!item.routes.some((route) => route.value === state.route)) {
      errors.push(`${item.label} 路由 ${state.route} 不受支持`);
      continue;
    }
    for (const field of item.fields) {
      const value = state.params[field.key];
      if (field.type === "number" &&
          (!Number.isFinite(Number(value)) || Number(value) < field.min || Number(value) > field.max)) {
        errors.push(`${item.label} ${field.label} 必须在 ${field.min}..${field.max}`);
      }
    }
    const range = mioRange(state.route);
    if (range) {
      for (const other of usedMio) {
        if (range.start <= other.end && range.end >= other.start) {
          errors.push(`${item.label} (${state.route}) 与 ${other.label} (${other.route}) MIO 冲突`);
        }
      }
      usedMio.push({ ...range, key, label: item.label, route: state.route });
    }
  }

  const software = config.software;
  if (!software.xsa.trim()) errors.push("software.xsa 不能为空");
  if (!software.workspace.trim()) errors.push("software.workspace 不能为空");
  if (!software.outputDirectory.trim()) errors.push("software.outputDirectory 不能为空");
  for (const [label, value] of [
    ["platform.name", software.platform.name],
    ["platform.processor", software.platform.processor],
    ["platform.domain", software.platform.domain]
  ]) {
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(value)) {
      errors.push(`software.${label} 必须是合法标识符`);
    }
  }
  if (!SOFTWARE_OSES.includes(software.platform.os)) {
    errors.push(`software.platform.os 不受支持: ${software.platform.os}`);
  }
  if (software.platform.os === "freertos10_xilinx" &&
      !config.peripherals.ttc0.enabled &&
      !config.peripherals.ttc1.enabled) {
    errors.push("FreeRTOS domain 至少需要启用 TTC0 或 TTC1 作为硬件定时器");
  }
  software.platform.bsp.libraries.forEach((library, index) => {
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(library)) {
      errors.push(`software.platform.bsp.libraries[${index}] 必须是合法库名`);
    }
  });
  const freertos = software.platform.freertos;
  for (const [key, min, max] of [
    ["tickRateHz", 1, 100000],
    ["maxPriorities", 1, 32],
    ["minimalStackSize", 64, 1048576],
    ["totalHeapSize", 1024, 2147483647],
    ["maxTaskNameLength", 1, 255],
    ["timerQueueLength", 1, 65535]
  ]) {
    if (!Number.isInteger(freertos[key]) || freertos[key] < min || freertos[key] > max) {
      errors.push(`software.platform.freertos.${key} 必须是 ${min}..${max} 的整数`);
    }
  }
  if (![0, 1, 2].includes(freertos.stackOverflowCheck)) {
    errors.push("software.platform.freertos.stackOverflowCheck 必须是 0、1 或 2");
  }
  if (!freertos.timerTaskPriority.trim() || !freertos.timerTaskStackDepth.trim()) {
    errors.push("FreeRTOS timer task priority/stack depth 不能为空");
  }
  if (!software.applications.length) errors.push("software.applications 至少需要一个应用");
  const applicationNames = new Set();
  software.applications.forEach((application, index) => {
    const prefix = `software.applications[${index}]`;
    if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(application.name)) {
      errors.push(`${prefix}.name 必须是合法标识符`);
    } else if (applicationNames.has(application.name)) {
      errors.push(`${prefix}.name 重复: ${application.name}`);
    }
    applicationNames.add(application.name);
    if (!APPLICATION_TEMPLATES.includes(application.template)) {
      errors.push(`${prefix}.template 不受支持: ${application.template}`);
    }
    if (application.template === "FreeRTOS Hello World" &&
        software.platform.os !== "freertos10_xilinx") {
      errors.push(`${prefix}.template 需要 freertos10_xilinx domain`);
    }
    if (["Hello World", "Peripheral Tests"].includes(application.template) &&
        software.platform.os !== "standalone") {
      errors.push(`${prefix}.template 仅支持 standalone domain`);
    }
    if (!["debug", "release"].includes(application.buildConfiguration)) {
      errors.push(`${prefix}.buildConfiguration 必须是 debug 或 release`);
    }
  });

  const deployment = config.deployment;
  if (!/^tcp:[^:]+:\d+$/.test(deployment.hwServerUrl)) {
    errors.push("deployment.hwServerUrl 必须形如 tcp:localhost:3121");
  }
  for (const key of ["bitstream", "xsa", "fsbl", "application", "bootImage"]) {
    if (!deployment[key].trim()) errors.push(`deployment.${key} 不能为空`);
  }
  for (const key of ["device", "processor"]) {
    if (!deployment.targetFilters[key].trim()) {
      errors.push(`deployment.targetFilters.${key} 不能为空`);
    }
  }
  if (!FLASH_TYPES.includes(deployment.flash.type)) {
    errors.push(`deployment.flash.type 不受支持: ${deployment.flash.type}`);
  }
  if (!/^(0x[0-9a-f]+|\d+)$/i.test(deployment.flash.offset)) {
    errors.push("deployment.flash.offset 必须是十进制或 0x 十六进制地址");
  }
  if (deployment.debug.stopAt &&
      !/^[A-Za-z_][A-Za-z0-9_:.]*$/.test(deployment.debug.stopAt)) {
    errors.push("deployment.debug.stopAt 必须是合法符号名或留空");
  }
  return { config, errors, usedMio };
}

function loadConfig(configPath, createIfMissing = false) {
  if (!fs.existsSync(configPath)) {
    if (!createIfMissing) throw new Error(`找不到 ZYNQMX 配置: ${configPath}`);
    return saveConfig(configPath, defaultConfig());
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(configPath, "utf8"));
  } catch (error) {
    throw new Error(`无法解析 ${configPath}: ${error.message}`);
  }
  const { config, errors } = validateConfig(parsed);
  if (errors.length) throw new Error(`ZYNQMX 配置错误:\n- ${errors.join("\n- ")}`);
  return config;
}

function saveConfig(configPath, input) {
  const { config, errors } = validateConfig(input);
  if (errors.length) throw new Error(`ZYNQMX 配置错误:\n- ${errors.join("\n- ")}`);
  fs.mkdirSync(path.dirname(configPath), { recursive: true });
  const temporary = `${configPath}.tmp`;
  fs.writeFileSync(temporary, `${JSON.stringify(config, null, 2)}\n`, "utf8");
  fs.renameSync(temporary, configPath);
  return config;
}

module.exports = {
  DEFAULT_MANIFEST,
  SOFTWARE_OSES,
  APPLICATION_TEMPLATES,
  FLASH_TYPES,
  defaultFreertosConfig,
  defaultSoftwareConfig,
  defaultDeploymentConfig,
  defaultConfig,
  normalizeConfig,
  validateConfig,
  loadConfig,
  saveConfig
};
