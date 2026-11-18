import { app, safeStorage } from "electron";
import { readFile, writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";

const SPOTIFY_CLIENT_ID = "9100c881271a4ffba838365e57159f55";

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
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error("Electron secure storage is unavailable.");
  }

  const encrypted = safeStorage.encryptString(refreshToken);
  await writeFile(TOKEN_PATH, encrypted);
}

export async function loadSpotifyRefreshToken(): Promise<string | null> {
  try {
    if (!safeStorage.isEncryptionAvailable()) {
      throw new Error("Electron secure storage is unavailable.");
    }

    const encrypted = await readFile(TOKEN_PATH);
    return safeStorage.decryptString(encrypted);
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
      client_id: SPOTIFY_CLIENT_ID,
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
