import { requestLyrics } from "../services/lyrics.service";

export async function fetchLyrics(
  _event: Electron.IpcMainInvokeEvent,
  trackId: string,
) {
  try {
    const result = await requestLyrics(trackId);

    if (typeof result !== "object" || result === null || !("Body" in result)) {
      return null;
    }

    return result;
  } catch (error: any) {
    return null;
  }
}
