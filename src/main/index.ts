import dotenv from "dotenv";
import path from "node:path";
import { app, shell, BrowserWindow, ipcMain, components } from "electron";

dotenv.config({
  path: app.isPackaged
    ? path.join(process.resourcesPath, ".env")
    : path.resolve(process.cwd(), ".env"),
});

import { electronApp, optimizer, is } from "@electron-toolkit/utils";
import { type Server } from "node:http";
import { join } from "path";

import { loginWithSpotify } from "./spotify/login";
import { searchSpotifyTracks } from "./spotify/search";
import { validateSpotifySession } from "./spotify/validate";
import {
  saveSpotifyRefreshToken,
  deleteSpotifyRefreshToken,
  refreshSpotifySession,
} from "./spotify/refresh";

import icon from "../../resources/icon.png?asset";
import { getSpotifyProfile } from "./spotify/profile";

let spotifyAccessToken: string | null = null;
let spotifyAccessTokenExpiresAt = 0;

let spotifyServer: Server | null = null;

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: true,

    minWidth: 875,
    minHeight: 500,

    title: "Music App",
    icon: path.join(app.getAppPath(), "build/icon.png"),

    frame: false,
    titleBarStyle: "hidden",

    ...(process.platform === "linux" ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      sandbox: false,
      // devTools: false,
    },
  });

  mainWindow.on("ready-to-show", () => {
    mainWindow.show();
  });

  mainWindow.on("maximize", () => {
    mainWindow.webContents.send("window:maximize");
  });

  mainWindow.on("unmaximize", () => {
    mainWindow.webContents.send("window:unmaximize");
  });

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url);
    return { action: "deny" };
  });

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
  }
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(async () => {
  await components.whenReady();

  console.log("Widevine status:", components.status());

  // Restore Spotify session
  try {
    const session = await refreshSpotifySession();

    if (session) {
      spotifyAccessToken = session.token;
      spotifyAccessTokenExpiresAt = session.expiry;

      const isValid = await validateSpotifySession(
        spotifyAccessToken,
        spotifyAccessTokenExpiresAt,
      );

      if (!isValid) {
        spotifyAccessToken = null;
        spotifyAccessTokenExpiresAt = 0;
        await deleteSpotifyRefreshToken();
      }
    }
  } catch (error) {
    console.error("Failed to restore Spotify session:", error);
  }

  // Set app user model id for windows
  electronApp.setAppUserModelId("com.musicapp");

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on("browser-window-created", (_, window) => {
    optimizer.watchWindowShortcuts(window);
  });

  // IPC test
  ipcMain.handle("app:minimize", (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    window?.minimize();
  });

  ipcMain.handle("app:maximize", (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);

    if (!window) return;

    if (window.isMaximized()) {
      window.unmaximize();
      return false;
    } else {
      window.maximize();
      return true;
    }
  });

  ipcMain.handle("app:is-maximized", (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    return window?.isMaximized() ?? false;
  });

  ipcMain.handle("app:close", (event) => {
    const window = BrowserWindow.fromWebContents(event.sender);
    window?.close();
  });

  ipcMain.handle("spotify:login", async () => {
    const data = await loginWithSpotify();

    spotifyServer = data.server;

    spotifyAccessToken = data.result.token;
    spotifyAccessTokenExpiresAt = data.result.expiry;

    await saveSpotifyRefreshToken(data.result.refreshToken);

    return {
      token: data.result.token,
      expiry: data.result.expiry,
    };
  });

  ipcMain.handle("spotify:restore-session", async () => {
    const session = await refreshSpotifySession();

    if (!session) {
      spotifyAccessToken = null;
      spotifyAccessTokenExpiresAt = 0;

      return false;
    }

    spotifyAccessToken = session.token;
    spotifyAccessTokenExpiresAt = session.expiry;

    const isValid = await validateSpotifySession(
      spotifyAccessToken,
      spotifyAccessTokenExpiresAt,
    );

    if (!isValid) {
      spotifyAccessToken = null;
      spotifyAccessTokenExpiresAt = 0;

      await deleteSpotifyRefreshToken();
    }

    return isValid;
  });

  ipcMain.handle("spotify:logout", async () => {
    if (spotifyServer?.listening) {
      spotifyServer.closeAllConnections();
      spotifyServer.close();
      spotifyServer = null;
    }

    spotifyAccessToken = null;
    spotifyAccessTokenExpiresAt = 0;

    await deleteSpotifyRefreshToken();
  });

  ipcMain.handle("spotify:validate-session", async () => {
    return validateSpotifySession(
      spotifyAccessToken,
      spotifyAccessTokenExpiresAt,
    );
  });

  ipcMain.handle("spotify:get-access-token", () => {
    if (!spotifyAccessToken) return null;

    if (Date.now() >= spotifyAccessTokenExpiresAt) {
      spotifyAccessToken = null;
      return null;
    }

    return spotifyAccessToken;
  });

  ipcMain.handle("spotify:profile", async () => {
    return getSpotifyProfile(spotifyAccessToken);
  });

  ipcMain.handle("spotify:search", async (_, query: string) => {
    return await searchSpotifyTracks(
      spotifyAccessToken,
      spotifyAccessTokenExpiresAt,
      query,
    );
  });

  createWindow();

  app.on("activate", function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

// In this file you can include the rest of your app"s specific main process
// code. You can also put them in separate files and require them here.
