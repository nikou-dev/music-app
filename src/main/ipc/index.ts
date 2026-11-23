import { registerAppIpc } from "./app.ipc";
import { registerSpotifyIpc } from "./spotify.ipc";
import { registerLyricsIpc } from "./lyrics.ipc";
import { registerWindowIpc } from "./window.ipc";

export function registerIpcHandlers() {
  registerAppIpc();
  registerSpotifyIpc();
  registerLyricsIpc();
  registerWindowIpc();
}
