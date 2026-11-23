import { ipcMain } from "electron";

import { windows } from "../windows";

export function registerWindowIpc() {
  ipcMain.handle("lyrics-window:open", () => {
    windows.pip.create();
  });

  ipcMain.handle("lyrics-window:close", () => {
    windows.pip.close();
  });
}
