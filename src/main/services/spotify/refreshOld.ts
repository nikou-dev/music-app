import { app, safeStorage } from "electron";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";

import { getSpotifyConfig } from "./config";

const TOKEN_PATH = join(app.getPath("userData"), "spotify-refresh-token.dat");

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

export async function saveSpotifyRefreshToken(
  refreshToken: string,
): Promise<void> {
  const available = await safeStorage.isAsyncEncryptionAvailable();
  if (!available) {
    throw new Error("Electron secure storage is unavailable.");
  }

  const encrypted = await safeStorage.encryptStringAsync(refreshToken);
  await writeFile(TOKEN_PATH, encrypted);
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
  try {
    await unlink(TOKEN_PATH);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }
}

export async function refreshSpotifySession(): Promise<RefreshedSpotifySession | null> {
  const { clientId } = getSpotifyConfig();

  const refreshToken = await loadSpotifyRefreshToken();

  if (!refreshToken) {
    return null;
  }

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
        "Failed to refresh Spotify session.",
    );
  }

  // Spotify can return a replacement refresh token.
  if (data.refresh_token) {
    await saveSpotifyRefreshToken(data.refresh_token);
  }

  return {
    token: data.access_token,
    expiry: Date.now() + (data.expires_in ?? 3600) * 1000,
  };
}
