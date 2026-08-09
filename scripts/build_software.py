#!/usr/bin/env python3
"""Build Zynq platform, BSP and applications through the Vitis Unified Python API."""

from __future__ import annotations

import json
import os
from pathlib import Path
import shutil
import sys
import traceback

import vitis


TEMPLATES = {
    "Empty Application(C)": "empty_application",
    "Hello World": "hello_world",
    "Peripheral Tests": "peripheral_tests",
    "FreeRTOS Hello World": "freertos_hello_world",
}

FREERTOS_PARAMETERS = {
    "tickRateHz": "freertos_tick_rate",
    "maxPriorities": "freertos_max_priorities",
    "minimalStackSize": "freertos_minimal_stack_size",
    "totalHeapSize": "freertos_total_heap_size",
    "maxTaskNameLength": "freertos_max_task_name",
    "usePreemption": "freertos_use_preemption",
    "useTimeSlicing": "freertos_use_timeslicing",
    "useMutexes": "freertos_use_mutexes",
    "useRecursiveMutexes": "freertos_use_recursive_mutexes",
    "useCountingSemaphores": "freertos_use_counting_semaphores",
    "stackOverflowCheck": "freertos_check_for_stack_overflow",
    "useAsserts": "freertos_use_freertos_asserts",
    "useTimers": "freertos_use_timers",
    "timerQueueLength": "freertos_timer_command_queue_length",
    "timerTaskPriority": "freertos_timer_task_priority",
    "timerTaskStackDepth": "freertos_timer_task_stack_depth",
    "useMallocFailedHook": "freertos_use_malloc_failed_hook",
}


def api_value(value: object) -> str:
    if isinstance(value, bool):
        return "ON" if value else "OFF"
    return str(value)


def find_artifact(root: Path, names: list[str], contains: str = "") -> Path:
    lowered = {name.lower() for name in names}
    candidates = sorted(
        item for item in root.rglob("*.elf")
        if item.name.lower() in lowered
        or (contains and contains.lower() in item.name.lower())
    )
    if not candidates:
        raise RuntimeError(f"在 {root} 中找不到: {', '.join(names)}")
    return candidates[0]


def configure_domain(domain: object, platform_config: dict[str, object]) -> None:
    os_name = str(platform_config["os"])
    bsp = dict(platform_config.get("bsp", {}))
    prefix = "freertos" if os_name == "freertos10_xilinx" else "standalone"
    if bsp.get("stdin"):
        domain.set_config("os", f"{prefix}_stdin", str(bsp["stdin"]))
    if bsp.get("stdout"):
        domain.set_config("os", f"{prefix}_stdout", str(bsp["stdout"]))
    for library in bsp.get("libraries", []):
        domain.set_lib(str(library))
    if os_name == "freertos10_xilinx":
        freertos = dict(platform_config.get("freertos", {}))
        for source_name, api_name in FREERTOS_PARAMETERS.items():
            domain.set_config("os", api_name, api_value(freertos[source_name]))


def main() -> None:
    request_name = os.environ.get("ZYNQMX_REQUEST_FILE", "")
    if not request_name:
        raise RuntimeError("缺少 ZYNQMX_REQUEST_FILE")
    request_path = Path(request_name).resolve()
    request = json.loads(request_path.read_text(encoding="utf-8"))
    xsa = Path(request["xsa"]).resolve()
    workspace = Path(request["workspace"]).resolve()
    output = Path(request["outputDirectory"]).resolve()
    platform_config = dict(request["platform"])
    platform_name = str(platform_config["name"])
    domain_name = str(platform_config["domain"])
    api_os = (
        "freertos"
        if str(platform_config["os"]) == "freertos10_xilinx"
        else str(platform_config["os"])
    )

    if not xsa.is_file():
        raise RuntimeError(f"XSA 不存在: {xsa}")
    if workspace.exists():
        shutil.rmtree(workspace)
    workspace.mkdir(parents=True)
    output.mkdir(parents=True, exist_ok=True)

    print(f"ZYNQMX|SW|START|{platform_name}", flush=True)
    client = vitis.create_client()
    client.set_workspace(str(workspace))
    if str(platform_config["os"]) == "freertos10_xilinx":
        # Vitis 2024.2 cannot create a FreeRTOS domain as the platform's
        # initial domain, but its public add_domain API supports it.
        platform = client.create_platform_component(
            name=platform_name,
            hw_design=str(xsa),
            no_boot_bsp=not bool(platform_config.get("buildFsbl", True)),
        )
        domain = platform.add_domain(
            name=domain_name,
            cpu=str(platform_config["processor"]),
            os=api_os,
        )
    else:
        platform = client.create_platform_component(
            name=platform_name,
            hw_design=str(xsa),
            cpu=str(platform_config["processor"]),
            os=api_os,
            domain_name=domain_name,
            no_boot_bsp=not bool(platform_config.get("buildFsbl", True)),
        )
        domain = platform.get_domain(domain_name)
    configure_domain(domain, platform_config)
    print(
        f"ZYNQMX|SW|PLATFORM|{platform_name}|{domain_name}|{platform_config['os']}",
        flush=True,
    )
    platform.build()
    platform_xpfm = client.find_platform_in_repos(platform_name)

    for application_config in request["applications"]:
        name = str(application_config["name"])
        template = TEMPLATES[str(application_config["template"])]
        print(f"ZYNQMX|SW|APP|{name}", flush=True)
        application = client.create_app_component(
            name=name,
            platform=platform_xpfm,
            domain=domain_name,
            template=template,
        )
        sources = str(application_config.get("sourcesPath", ""))
        if sources:
            application.import_files(from_loc=sources, dest_dir_in_cmp="src")
        if str(application_config["buildConfiguration"]).lower() == "debug":
            application.set_app_config(
                key="USER_COMPILE_OPTIMIZATION_LEVEL", values="-O0"
            )
            application.set_app_config(key="USER_COMPILE_DEBUG_LEVEL", values="-g3")
        else:
            application.set_app_config(
                key="USER_COMPILE_OPTIMIZATION_LEVEL", values="-O2"
            )
            application.set_app_config(key="USER_COMPILE_DEBUG_LEVEL", values="")
        application.build()
        elf = find_artifact(workspace / name, [f"{name}.elf"])
        shutil.copy2(elf, output / f"{name}.elf")

    if bool(platform_config.get("buildFsbl", True)):
        fsbl = find_artifact(workspace / platform_name, ["fsbl.elf"], "fsbl")
        shutil.copy2(fsbl, output / "fsbl.elf")
    print(f"ZYNQMX|SW|DONE|{output}", flush=True)


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        traceback.print_exc()
        print(f"ZYNQMX|SW|ERROR|{error}", file=sys.stderr, flush=True)
        raise SystemExit(1)
    finally:
        try:
            vitis.dispose()
        except Exception:
            pass
