import { app, BrowserWindow, ipcMain, nativeImage } from "electron";
import { join } from "node:path";

let isPlaying = false;

export function setupTaskbarControls(win: BrowserWindow) {
  const taskbarPath = app.isPackaged
    ? join(process.resourcesPath, "taskbar")
    : join(app.getAppPath(), "resources", "taskbar");

  const icon = (name: string) =>
    nativeImage.createFromPath(join(taskbarPath, `${name}.png`));

  const updateButtons = () => {
    win.setThumbarButtons([
      {
        tooltip: "Previous",
        icon: icon("previous"),
        click: () => win.webContents.send("taskbar:previous"),
      },
      {
        tooltip: isPlaying ? "Pause" : "Play",
        icon: icon(isPlaying ? "pause" : "play"),
        click: () => win.webContents.send("taskbar:toggle-playback"),
      },
      {
        tooltip: "Next",
        icon: icon("next"),
        click: () => win.webContents.send("taskbar:next"),
      },
    ]);
  };

  ipcMain.on("taskbar:set-playing", (_event, playing: boolean) => {
    isPlaying = playing;
    updateButtons();
  });

  updateButtons();
}
