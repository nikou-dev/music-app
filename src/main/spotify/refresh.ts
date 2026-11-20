import { app, safeStorage } from "electron";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";

import { getSpotifyConfig } from "./config";

const TOKEN_PATH = join(app.getPath("userData"), "spotify-refresh-token.dat");

const REFRESH_BUFFER = 60_000;

interface RefreshResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

export interface RefreshedSpotifySession {
  token: string;
  expiry: number;
}

let cachedSession: RefreshedSpotifySession | null = null;

let refreshPromise: Promise<RefreshedSpotifySession | null> | null = null;

export async function saveSpotifyRefreshToken(
  refreshToken: string,
): Promise<void> {
  const available = await safeStorage.isAsyncEncryptionAvailable();

  if (!available) {
    throw new Error("Electron secure storage is unavailable.");
  }

  const encrypted = await safeStorage.encryptStringAsync(refreshToken);

  await writeFile(TOKEN_PATH, encrypted);

  // The refresh token remains unchanged, so the cached session stays valid.
}

export async function loadSpotifyRefreshToken(): Promise<string | null> {
  try {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) {
      throw new Error("Electron secure storage is unavailable.");
    }

    const encrypted = await readFile(TOKEN_PATH);
    const decrypted = await safeStorage.decryptStringAsync(encrypted);

    return decrypted.result;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }

    throw error;
  }
}

export async function deleteSpotifyRefreshToken(): Promise<void> {
  cachedSession = null;

  try {
    await unlink(TOKEN_PATH);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }
}

export async function refreshSpotifySession(): Promise<RefreshedSpotifySession | null> {
  // Reuse an existing valid access token.
  if (cachedSession && Date.now() < cachedSession.expiry - REFRESH_BUFFER) {
    return cachedSession;
  }

  // Prevent multiple simultaneous refresh requests.
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const refreshToken = await loadSpotifyRefreshToken();

    if (!refreshToken) {
      cachedSession = null;
      return null;
    }

    const { clientId } = getSpotifyConfig();

    const response = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: clientId,
      }),
    });

    const data = (await response.json()) as RefreshResponse;

    if (!response.ok || !data.access_token) {
      if (data.error === "invalid_grant") {
        await deleteSpotifyRefreshToken();
        return null;
      }

      throw new Error(
        data.error_description ??
          data.error ??
          `Failed to refresh Spotify session (${response.status}).`,
      );
    }

    // Preserve the existing refresh token unless Spotify replaces it.
    if (data.refresh_token && data.refresh_token !== refreshToken) {
      await saveSpotifyRefreshToken(data.refresh_token);
    }

    const session: RefreshedSpotifySession = {
      token: data.access_token,
      expiry: Date.now() + (data.expires_in ?? 3600) * 1000,
    };

    cachedSession = session;

    return session;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}
