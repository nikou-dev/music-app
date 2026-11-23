import { ipcMain } from "electron";

import { fetchLyrics } from "../controllers/lyrics.controller";

export function registerLyricsIpc() {
  ipcMain.handle("lyrics:fetch", fetchLyrics);
}
