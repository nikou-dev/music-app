import { contextBridge, ipcRenderer } from "electron";
import { electronAPI } from "@electron-toolkit/preload";

// Custom APIs for renderer
const customElectronAPI = {
  close: () => ipcRenderer.invoke("app:close"),
  minimize: () => ipcRenderer.invoke("app:minimize"),
  maximize: () => ipcRenderer.invoke("app:maximize"),

  isMaximized: () => ipcRenderer.invoke("app:is-maximized"),
  onMaximize: (callback: () => void) =>
    ipcRenderer.on("window:maximize", callback),
  onUnmaximize: (callback: () => void) =>
    ipcRenderer.on("window:unmaximize", callback),
  removeMaximizeListeners: () => {
    ipcRenderer.removeAllListeners("window:maximize");
    ipcRenderer.removeAllListeners("window:unmaximize");
  },

  spotify: {
    login: () => ipcRenderer.invoke("spotify:login"),
    logout: () => ipcRenderer.invoke("spotify:logout"),
    restoreSession: () => ipcRenderer.invoke("spotify:restore-session"),
    validateSession: () => ipcRenderer.invoke("spotify:validate-session"),
    getAccessToken: () => ipcRenderer.invoke("spotify:get-access-token"),
    getProfile: () => ipcRenderer.invoke("spotify:profile"),
    search: (query: string) => ipcRenderer.invoke("spotify:search", query),
    getPlaylist: (playlistId: string) =>
      ipcRenderer.invoke("spotify:get-playlist", playlistId),
    getAlbum: (albumId: string) =>
      ipcRenderer.invoke("spotify:get-album", albumId),
    getArtist: (artistId: string) =>
      ipcRenderer.invoke("spotify:get-artist", artistId),
    getArtistAlbums: (artistId: string) =>
      ipcRenderer.invoke("spotify:get-artist-albums", artistId),
    getArtistTracks: (artistId: string, artistName: string) =>
      ipcRenderer.invoke("spotify:get-artist-tracks", artistId, artistName),
  },

  lyrics: {
    fetch: (trackId: string) => ipcRenderer.invoke("lyrics:fetch", trackId),
    openLyricsWindow: () => ipcRenderer.invoke("lyrics-window:open"),
    closeLyricsWindow: () => ipcRenderer.invoke("lyrics-window:close"),
  },

  playback: {
    onRefresh: (callback: () => void) => {
      const listener = () => callback();

      ipcRenderer.on("playback:refresh", listener);

      return () => {
        ipcRenderer.removeListener("playback:refresh", listener);
      };
    },
  },

  taskbar: {
    onPrevious: (callback: () => void) => {
      ipcRenderer.on("taskbar:previous", callback);
      return () => ipcRenderer.removeListener("taskbar:previous", callback);
    },

    onTogglePlayback: (callback: () => void) => {
      ipcRenderer.on("taskbar:toggle-playback", callback);
      return () =>
        ipcRenderer.removeListener("taskbar:toggle-playback", callback);
    },

    onNext: (callback: () => void) => {
      ipcRenderer.on("taskbar:next", callback);
      return () => ipcRenderer.removeListener("taskbar:next", callback);
    },

    setPlaying: (playing: boolean) =>
      ipcRenderer.send("taskbar:set-playing", playing),
  },
};

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld("electron", electronAPI);
    contextBridge.exposeInMainWorld("electronAPI", customElectronAPI);
  } catch (error) {
    console.error(error);
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI;
  // @ts-ignore (define in dts)
  window.electronAPI = customElectronAPI;
}
