"use strict";

const vscode = require("vscode");
const { ZynqMxController } = require("./controller");

function guarded(action) {
  return async () => {
    try {
      await action();
    } catch (error) {
      vscode.window.showErrorMessage(`ZYNQMX: ${error.message}`);
    }
  };
}

function activate(context) {
  const controller = new ZynqMxController(context);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider("zynqMx.mainView", controller),
    vscode.commands.registerCommand("zynqMx.openDesigner", () => controller.openPanel()),
    vscode.commands.registerCommand("zynqMx.generate", guarded(() => controller.generate())),
    vscode.commands.registerCommand(
      "zynqMx.buildSoftware",
      guarded(() => controller.buildSoftware())
    ),
    vscode.commands.registerCommand(
      "zynqMx.listTargets",
      guarded(() => controller.deploy("targets"))
    ),
    vscode.commands.registerCommand(
      "zynqMx.programBitstream",
      guarded(() => controller.deploy("program-bitstream"))
    ),
    vscode.commands.registerCommand(
      "zynqMx.programFlash",
      guarded(() => controller.deploy("program-flash"))
    ),
    vscode.commands.registerCommand(
      "zynqMx.runApplication",
      guarded(() => controller.deploy("run"))
    ),
    vscode.commands.registerCommand(
      "zynqMx.debugApplication",
      guarded(() => controller.debug())
    ),
    vscode.commands.registerCommand("zynqMx.validate", () => {
      try {
        controller.validateCurrent();
      } catch (error) {
        vscode.window.showErrorMessage(`ZYNQMX: ${error.message}`);
      }
    })
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
