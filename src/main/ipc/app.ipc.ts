import { ipcMain, BrowserWindow } from "electron";

export function registerAppIpc() {
  const getWindow = (event: Electron.IpcMainInvokeEvent) =>
    BrowserWindow.fromWebContents(event.sender);

  ipcMain.handle("app:minimize", (event) => {
    getWindow(event)?.minimize();
  });

  ipcMain.handle("app:maximize", (event) => {
    const window = getWindow(event);

    if (!window) return false;

    if (window.isMaximized()) {
      window.unmaximize();
      return false;
    }

    window.maximize();
    return true;
  });

  ipcMain.handle("app:is-maximized", (event) => {
    return getWindow(event)?.isMaximized() ?? false;
  });

  ipcMain.handle("app:close", (event) => {
    getWindow(event)?.close();
  });
}
