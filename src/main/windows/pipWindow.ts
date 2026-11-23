import { join } from "node:path";

import { BrowserWindow } from "electron";
import { is } from "@electron-toolkit/utils";

let pipWindow: BrowserWindow | null = null;

export function createPIPWindow(mainWindow: BrowserWindow) {
  if (pipWindow && !pipWindow.isDestroyed()) {
    pipWindow.show();
    pipWindow.focus();
    return;
  }

  mainWindow.hide();

  pipWindow = new BrowserWindow({
    width: 420,
    height: 280,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    titleBarStyle: "hidden",
    roundedCorners: true,
    resizable: true,
    alwaysOnTop: true,
    hasShadow: true,

    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      sandbox: false,
    },
  });

  pipWindow.setAlwaysOnTop(true, "floating");

  pipWindow.on("ready-to-show", () => {
    pipWindow?.show();
  });

  pipWindow.on("closed", () => {
    pipWindow = null;

    if (!mainWindow.isDestroyed()) {
      mainWindow.show();
      mainWindow.focus();
      mainWindow.webContents.send("playback:refresh");
    }
  });

  if (is.dev && process.env.ELECTRON_RENDERER_URL) {
    const url = new URL(process.env.ELECTRON_RENDERER_URL);
    url.searchParams.set("window", "lyrics");

    pipWindow.loadURL(url.toString());
  } else {
    pipWindow.loadFile(join(__dirname, "../renderer/index.html"), {
      query: { window: "lyrics" },
    });
  }
}

export function removePIPWindow() {
  if (!pipWindow || pipWindow.isDestroyed()) return;

  pipWindow.close();
}
