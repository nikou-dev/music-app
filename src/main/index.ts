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

let mainWindow: BrowserWindow | null = null;
let lyricsWindow: BrowserWindow | null = null;

function createLyricsWindow(): void {
  if (lyricsWindow && !lyricsWindow.isDestroyed()) {
    lyricsWindow.show();
    lyricsWindow.focus();
    return;
  }

  mainWindow?.hide();

  lyricsWindow = new BrowserWindow({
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

  lyricsWindow.setAlwaysOnTop(true, "floating");

  lyricsWindow.on("ready-to-show", () => {
    lyricsWindow?.show();
  });

  lyricsWindow.on("closed", () => {
    lyricsWindow = null;

    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
      mainWindow.focus();

      mainWindow.webContents.send("playback:refresh");
    }
  });

  if (is.dev && process.env["ELECTRON_RENDERER_URL"]) {
    const url = new URL(process.env["ELECTRON_RENDERER_URL"]);
    url.searchParams.set("window", "lyrics");

    lyricsWindow.loadURL(url.toString());
  } else {
    lyricsWindow.loadFile(join(__dirname, "../renderer/index.html"), {
      query: {
        window: "lyrics",
      },
    });
  }
}

function createWindow(): void {
  // Create the browser window.
  mainWindow = new BrowserWindow({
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
    if (!mainWindow) return;
    mainWindow.show();
  });

  mainWindow.on("maximize", () => {
    if (!mainWindow) return;
    mainWindow.webContents.send("window:maximize");
  });

  mainWindow.on("unmaximize", () => {
    if (!mainWindow) return;
    mainWindow.webContents.send("window:unmaximize");
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url === "about:blank") {
      return {
        action: "allow",
        overrideBrowserWindowOptions: {
          webPreferences: {
            sandbox: false,
            nodeIntegration: false,
            contextIsolation: true,
          },
        },
      };
    }

    shell.openExternal(url);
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
    // Session was already restored during application startup.
    if (spotifyAccessToken && Date.now() < spotifyAccessTokenExpiresAt) {
      return true;
    }

    const session = await refreshSpotifySession();

    if (!session) {
      spotifyAccessToken = null;
      spotifyAccessTokenExpiresAt = 0;

      return false;
    }

    spotifyAccessToken = session.token;
    spotifyAccessTokenExpiresAt = session.expiry;

    return true;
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
    if (!spotifyAccessToken) {
      throw new Error("Spotify session is not authenticated.");
    }

    return getSpotifyProfile(spotifyAccessToken);
  });

  ipcMain.handle("spotify:search", async (_, query: string) => {
    return await searchSpotifyTracks(
      spotifyAccessToken,
      spotifyAccessTokenExpiresAt,
      query,
    );
  });

  ipcMain.handle(
    "lyrics:fetch",
    async (_event, trackId: string): Promise<any> => {
      if (typeof trackId !== "string" || !trackId.trim()) {
        return null;
      }

      try {
        const requestUrl = `https://api.spicylyrics.org/v1/lyrics/${trackId}`;
        const response = await fetch(requestUrl, {
          headers: {
            Authorization: `Bearer ${process.env.SPICY_LYRICS_KEY}`,
          },
        });

        if (!response.ok) {
          console.error(`Spicy Lyrics request failed: ${response.status}`);
          return null;
        }

        const result: unknown = await response.json();

        if (
          typeof result !== "object" ||
          result === null ||
          !("Body" in result)
        ) {
          return null;
        }

        return result;
      } catch (error) {
        console.error("Failed to fetch lyrics:", error);
        return null;
      }
    },
  );

  ipcMain.handle("lyrics-window:open", () => {
    createLyricsWindow();
  });

  ipcMain.handle("lyrics-window:close", () => {
    if (!lyricsWindow || lyricsWindow.isDestroyed()) return;
    lyricsWindow.close();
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
