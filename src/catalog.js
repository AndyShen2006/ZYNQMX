"use strict";

const DEVICES = Object.freeze({
  xc7z010: {
    label: "XC7Z010",
    description: "Zynq-7000，双核 Cortex-A9，约 28K logic cells",
    parts: ["xc7z010clg400-1"]
  },
  xc7z020: {
    label: "XC7Z020",
    description: "Zynq-7000，双核 Cortex-A9，约 85K logic cells",
    parts: ["xc7z020clg400-1"]
  }
});

function route(value, label = value) {
  return { value, label };
}

function numberField(key, label, defaultValue, min, max, property) {
  return { key, label, type: "number", default: defaultValue, min, max, property };
}

function selectField(key, label, defaultValue, options, property) {
  return { key, label, type: "select", default: defaultValue, options, property };
}

const PERIPHERALS = Object.freeze({
  uart0: peripheral("UART0", "通信", "串口控制器 0", "PCW_UART0_PERIPHERAL_ENABLE",
    "PCW_UART0_UART0_IO", [route("EMIO"), route("MIO 46 .. 47")], [
      selectField("baudRate", "波特率", 115200, [9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600],
        "PCW_UART0_BAUD_RATE")
    ]),
  uart1: peripheral("UART1", "通信", "串口控制器 1", "PCW_UART1_PERIPHERAL_ENABLE",
    "PCW_UART1_UART1_IO", [route("EMIO"), route("MIO 48 .. 49")], [
      selectField("baudRate", "波特率", 115200, [9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600],
        "PCW_UART1_BAUD_RATE")
    ]),
  i2c0: peripheral("I²C0", "通信", "I²C 控制器 0", "PCW_I2C0_PERIPHERAL_ENABLE",
    "PCW_I2C0_I2C0_IO", [route("EMIO"), route("MIO 50 .. 51")]),
  i2c1: peripheral("I²C1", "通信", "I²C 控制器 1", "PCW_I2C1_PERIPHERAL_ENABLE",
    "PCW_I2C1_I2C1_IO", [route("EMIO"), route("MIO 48 .. 49")]),
  spi0: peripheral("SPI0", "通信", "SPI 主/从控制器 0", "PCW_SPI0_PERIPHERAL_ENABLE",
    "PCW_SPI0_SPI0_IO", [route("EMIO"), route("MIO 10 .. 15")]),
  spi1: peripheral("SPI1", "通信", "SPI 主/从控制器 1", "PCW_SPI1_PERIPHERAL_ENABLE",
    "PCW_SPI1_SPI1_IO", [route("EMIO")]),
  can0: peripheral("CAN0", "通信", "CAN 控制器 0（需要外部收发器）", "PCW_CAN0_PERIPHERAL_ENABLE",
    "PCW_CAN0_CAN0_IO", [route("EMIO"), route("MIO 46 .. 47")]),
  can1: peripheral("CAN1", "通信", "CAN 控制器 1（需要外部收发器）", "PCW_CAN1_PERIPHERAL_ENABLE",
    "PCW_CAN1_CAN1_IO", [route("EMIO"), route("MIO 48 .. 49")]),

  gpio: peripheral("GPIO", "通用 IO", "PS GPIO；EMIO 最多 64 位", "PCW_GPIO_PERIPHERAL_ENABLE",
    null, [route("EMIO")], [
      numberField("width", "EMIO 位宽", 32, 1, 64, "PCW_GPIO_EMIO_GPIO_WIDTH")
    ], {
      extraProperties: {
        PCW_GPIO_EMIO_GPIO_ENABLE: 1
      }
    }),
  ttc0: peripheral("TTC0", "定时器", "三通道定时/计数器 0", "PCW_TTC0_PERIPHERAL_ENABLE",
    "PCW_TTC0_TTC0_IO", [route("EMIO")]),
  ttc1: peripheral("TTC1", "定时器", "三通道定时/计数器 1", "PCW_TTC1_PERIPHERAL_ENABLE",
    "PCW_TTC1_TTC1_IO", [route("EMIO")]),
  wdt: peripheral("WDT", "定时器", "系统看门狗", "PCW_WDT_PERIPHERAL_ENABLE",
    "PCW_WDT_WDT_IO", [route("EMIO")]),

  sdio0: peripheral("SDIO0", "存储与网络", "SD/SDIO 控制器 0", "PCW_SD0_PERIPHERAL_ENABLE",
    "PCW_SD0_SD0_IO", [route("EMIO"), route("MIO 40 .. 45")]),
  sdio1: peripheral("SDIO1", "存储与网络", "SD/SDIO 控制器 1", "PCW_SD1_PERIPHERAL_ENABLE",
    "PCW_SD1_SD1_IO", [route("EMIO")]),
  enet0: peripheral("GigE0", "存储与网络", "千兆以太网控制器 0", "PCW_ENET0_PERIPHERAL_ENABLE",
    "PCW_ENET0_ENET0_IO", [route("EMIO", "EMIO / GMII"), route("MIO 16 .. 27", "MIO 16 .. 27 / RGMII")]),
  enet1: peripheral("GigE1", "存储与网络", "千兆以太网控制器 1", "PCW_ENET1_PERIPHERAL_ENABLE",
    "PCW_ENET1_ENET1_IO", [route("EMIO", "EMIO / GMII")]),
  qspi: peripheral("Quad SPI", "存储与网络", "启动 Flash 接口（固定 MIO）", "PCW_QSPI_PERIPHERAL_ENABLE",
    null, [route("MIO 1 .. 6")], [], {
      extraProperties: {
        PCW_QSPI_GRP_SINGLE_SS_ENABLE: 1
      }
    }),
  usb0: peripheral("USB0", "存储与网络", "USB 2.0 ULPI 控制器 0（固定 MIO）", "PCW_USB0_PERIPHERAL_ENABLE",
    null, [route("MIO 28 .. 39")]),
  usb1: peripheral("USB1", "存储与网络", "USB 2.0 ULPI 控制器 1（固定 MIO）", "PCW_USB1_PERIPHERAL_ENABLE",
    null, [route("MIO 40 .. 51")])
});

function peripheral(label, group, description, enableProperty, routeProperty, routes, fields = [], extra = {}) {
  return {
    label,
    group,
    description,
    enableProperty,
    routeProperty,
    routes,
    fields,
    ...extra
  };
}

function defaultPeripheralState(item) {
  return {
    enabled: false,
    route: item.routes[0]?.value || "",
    params: Object.fromEntries(item.fields.map((field) => [field.key, field.default]))
  };
}

function defaultPeripherals() {
  return Object.fromEntries(Object.entries(PERIPHERALS).map(([key, item]) => [
    key,
    defaultPeripheralState(item)
  ]));
}

function propertiesFromConfig(config) {
  const properties = {
    PCW_USE_M_AXI_GP0: config.axi.mGp0 ? 1 : 0,
    PCW_USE_M_AXI_GP1: config.axi.mGp1 ? 1 : 0,
    PCW_USE_S_AXI_GP0: config.axi.sGp0 ? 1 : 0,
    PCW_USE_S_AXI_GP1: config.axi.sGp1 ? 1 : 0,
    PCW_USE_S_AXI_HP0: config.axi.sHp0 ? 1 : 0,
    PCW_USE_S_AXI_HP1: config.axi.sHp1 ? 1 : 0,
    PCW_USE_S_AXI_HP2: config.axi.sHp2 ? 1 : 0,
    PCW_USE_S_AXI_HP3: config.axi.sHp3 ? 1 : 0,
    PCW_USE_S_AXI_ACP: config.axi.sAcp ? 1 : 0,
    PCW_IRQ_F2P_INTR: config.axi.irqF2p ? 1 : 0
  };

  config.clocks.forEach((clock, index) => {
    properties[`PCW_EN_CLK${index}_PORT`] = clock.enabled ? 1 : 0;
    properties[`PCW_FPGA${index}_PERIPHERAL_FREQMHZ`] = Number(clock.frequencyMHz);
  });

  for (const [key, item] of Object.entries(PERIPHERALS)) {
    const state = config.peripherals[key];
    properties[item.enableProperty] = state.enabled ? 1 : 0;
    if (!state.enabled) continue;
    if (item.routeProperty) properties[item.routeProperty] = state.route;
    for (const field of item.fields) {
      if (field.property) properties[field.property] = state.params[field.key];
    }
    Object.assign(properties, item.extraProperties || {});
  }
  return properties;
}

function mioRange(routeValue) {
  const match = String(routeValue).match(/^MIO\s+(\d+)\s+\.\.\s+(\d+)$/);
  if (!match) return null;
  return { start: Number(match[1]), end: Number(match[2]) };
}

module.exports = {
  DEVICES,
  PERIPHERALS,
  defaultPeripheralState,
  defaultPeripherals,
  propertiesFromConfig,
  mioRange
};
