import dotenv from "dotenv";
import path from "node:path";

import { app, BrowserWindow, components } from "electron";

import { electronApp, optimizer } from "@electron-toolkit/utils";

import { createMainWindow } from "./windows/mainWindow";
import { registerIpcHandlers } from "./ipc";

import { refreshSpotifySession } from "./services/spotify/refresh";
import { spotifySession } from "./services/session.service";

dotenv.config({
  path: app.isPackaged
    ? path.join(process.resourcesPath, ".env")
    : path.resolve(process.cwd(), ".env"),
});

app.whenReady().then(async () => {
  await components.whenReady();

  electronApp.setAppUserModelId("com.musicapp");

  app.on("browser-window-created", (_, window) => {
    optimizer.watchWindowShortcuts(window);
  });

  // Restore Spotify session
  try {
    const session = await refreshSpotifySession();

    if (session) {
      spotifySession.setSession(session);
    }
  } catch (error) {
    console.error("Failed to restore Spotify session:", error);
  }

  registerIpcHandlers();

  createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
