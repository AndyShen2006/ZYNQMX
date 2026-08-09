# ZYNQMX

ZYNQMX 是独立于 XCI Killer 与具体 RTL 工程的 Zynq-7000 VS Code 开发环境。
它把常见的 Vivado/Vitis 操作固化为可版本控制的 `zynqmx.json`、批处理脚本和
VS Code 图形界面，日常开发不需要打开 Vivado 或 Vitis GUI。

当前支持：

- XC7Z010、XC7Z020 的 UART、I²C、SPI、CAN、GPIO、TTC、WDT、SDIO、
  Ethernet、QSPI、USB、FCLK、PS-PL AXI 与 IRQ 配置
- MIO/EMIO 路由和 MIO 占用冲突检查
- Vivado batch 生成 PS7 Block Design、wrapper 和 XSA
- `vitis -s` Unified Python API 创建 platform、domain、BSP、FSBL 和 Application
- `standalone` 与 `freertos10_xilinx` domain
- FreeRTOS tick、优先级、stack、heap、mutex、semaphore、assert、timer 和 hook 配置
- XSDB 扫描 target、JTAG 下载 bitstream、初始化 PS7、下载 ELF、运行和交互调试
- `program_flash` 将 `BOOT.BIN` 烧录到 Zynq QSPI，并支持 erase/blank-check/verify
- 需要时自动启动本机 `hw_server`

ZYNQMX 不替代 AMD 的编译器、驱动库和硬件服务；它在 VS Code 中编排
Vivado/Vitis/XSDB/program_flash 的无界面入口。

## 安装

```bash
npm install
npm test
npm run package
code --install-extension zynqmx-0.3.0.vsix
```

安装后从活动栏打开 ZYNQMX，或执行 `ZYNQMX: 打开芯片配置器`。配置保存在
工作区的 `zynqmx.json`。工具路径可在 VS Code 设置中覆盖：

- `zynqMx.vivadoPath`
- `zynqMx.vitisPath`
- `zynqMx.xsdbPath`
- `zynqMx.programFlashPath`
- `zynqMx.hwServerPath`

## CLI 与 RTL 工作流

```bash
node bin/zynqmx.js validate --manifest /path/to/zynqmx.json
node bin/zynqmx.js emit --manifest /path/to/zynqmx.json
node bin/zynqmx.js generate --manifest /path/to/zynqmx.json
node bin/zynqmx.js software --manifest /path/to/zynqmx.json
node bin/zynqmx.js targets --manifest /path/to/zynqmx.json
node bin/zynqmx.js program-bitstream --manifest /path/to/zynqmx.json
node bin/zynqmx.js program-flash --manifest /path/to/zynqmx.json
node bin/zynqmx.js run --manifest /path/to/zynqmx.json
node bin/zynqmx.js debug --manifest /path/to/zynqmx.json
```

`emit` 只生成可集成的 `ps7-properties.tcl`、`system.tcl` 与摘要，不启动
Vivado。`generate` 进一步通过 Vivado batch 导出 XSA。

`software` 运行 `vitis -s scripts/build_software.py`，重新创建所配置的
workspace，并构建 platform/domain/BSP/FSBL/ELF。该实现不调用已弃用的 XSCT
工程管理命令；只在硬件下载与调试阶段使用 XSDB。

`debug` 进入 XSDB 交互终端。完成配置与下载后，可继续使用 `stop`、`stp`、
`nxt`、`print`、`locals`、`bt`、`con` 等 XSDB 命令。

## Standalone / FreeRTOS

`software.platform.os` 可选 `standalone` 或 `freertos10_xilinx`。FreeRTOS 示例：

```json
{
  "software": {
    "xsa": "build/hw/receiver.xsa",
    "workspace": "build/vitis-freertos",
    "outputDirectory": "build/hw",
    "platform": {
      "name": "receiver_freertos_platform",
      "processor": "ps7_cortexa9_0",
      "os": "freertos10_xilinx",
      "domain": "freertos_domain",
      "buildFsbl": true,
      "bsp": {
        "stdin": "ps7_uart_0",
        "stdout": "ps7_uart_0",
        "libraries": []
      },
      "freertos": {
        "tickRateHz": 100,
        "maxPriorities": 8,
        "minimalStackSize": 200,
        "totalHeapSize": 65536,
        "maxTaskNameLength": 10,
        "usePreemption": true,
        "useTimeSlicing": true,
        "useMutexes": true,
        "useRecursiveMutexes": true,
        "useCountingSemaphores": true,
        "stackOverflowCheck": 2,
        "useAsserts": true,
        "useTimers": true,
        "timerQueueLength": 10,
        "timerTaskPriority": "configMAX_PRIORITIES-1",
        "timerTaskStackDepth": "configMINIMAL_STACK_SIZE",
        "useMallocFailedHook": true
      }
    },
    "applications": [
      {
        "name": "freertos_hello",
        "template": "FreeRTOS Hello World",
        "sources": "",
        "buildConfiguration": "debug"
      }
    ]
  }
}
```

模板自带源码时 `sources` 可留空；填写目录后，ZYNQMX 会将自有 PS 源码导入
Application 的 `src`。

## 下载与 QSPI

下载配置位于 `deployment`：

```json
{
  "deployment": {
    "hwServerUrl": "tcp:localhost:3121",
    "autoStartHwServer": true,
    "bitstream": "build/hw/receiver.bit",
    "xsa": "build/hw/receiver.xsa",
    "fsbl": "build/hw/fsbl.elf",
    "application": "build/hw/receiver_app.elf",
    "bootImage": "build/hw/BOOT.BIN",
    "targetFilters": {
      "device": "name =~ \"xc7z*\"",
      "processor": "name =~ \"*Cortex-A9*#0\""
    },
    "flash": {
      "type": "qspi-x4-single",
      "offset": "0x0",
      "verify": true,
      "blankCheck": false,
      "eraseAll": false,
      "targetName": ""
    },
    "debug": {
      "resetSystem": true,
      "programBitstream": true,
      "initializePs": true,
      "downloadElf": true,
      "stopAt": "main",
      "runAfterDownload": false
    }
  }
}
```

烧录 QSPI 前应先用工程工作流生成包含 FSBL、bitstream 和应用 ELF 的
`BOOT.BIN`。ZYNQMX 会把 BOOT.BIN 与 FSBL 传给 AMD `program_flash`。
target filter 或 flash type 必须与实际板卡/JTAG 链一致。

## 集成边界

XCI Killer 只通过 VS Code 命令打开本扩展，不包含 ZYNQMX 源码。Receiver 等
RTL 工程只调用独立的 `bin/zynqmx.js`，所以 ZYNQMX 可单独升级、测试和发布。

当前硬件配置重点仍是 XC7Z010/XC7Z020。DDR 器件时序、板级 preset、Linux/
PetaLinux 和更多器件会在后续版本扩展。

参考：

- AMD Vitis Unified Software Platform Documentation:
  https://docs.amd.com/r/en-US/ug1400-vitis-embedded/
- AMD XSDB Reference Guide:
  https://docs.amd.com/r/en-US/ug1725-xsdb-reference-guide/
- AMD Zynq-7000 TRM:
  https://docs.amd.com/r/en-US/ug585-zynq-7000-SoC-TRM/
