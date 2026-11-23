import { ipcMain } from "electron";

import {
  login,
  restoreSession,
  logout,
  validateSession,
  getAccessToken,
  getProfile,
  searchTracks,
  getPlaylist,
  getAlbum,
  getArtist,
  getArtistAlbums,
  getArtistTracks,
} from "../controllers/spotify.controller";

export function registerSpotifyIpc() {
  ipcMain.handle("spotify:login", login);
  ipcMain.handle("spotify:restore-session", restoreSession);
  ipcMain.handle("spotify:logout", logout);
  ipcMain.handle("spotify:validate-session", validateSession);
  ipcMain.handle("spotify:get-access-token", getAccessToken);
  ipcMain.handle("spotify:profile", getProfile);
  ipcMain.handle("spotify:search", searchTracks);
  ipcMain.handle("spotify:get-playlist", getPlaylist);
  ipcMain.handle("spotify:get-album", getAlbum);
  ipcMain.handle("spotify:get-artist", getArtist);
  ipcMain.handle("spotify:get-artist-albums", getArtistAlbums);
  ipcMain.handle("spotify:get-artist-tracks", getArtistTracks);
}
