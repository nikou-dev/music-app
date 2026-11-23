import {
  loginWithSpotify,
  searchSpotify,
  validateSpotifySession,
  getSpotifyProfile,
  getSpotifyPlaylist,
  saveSpotifyRefreshToken,
  deleteSpotifyRefreshToken,
  refreshSpotifySession,
  getSpotifyAlbum,
  getSpotifyArtist,
  getSpotifyArtistAlbums,
  getSpotifyArtistTracks,
} from "../services/spotify.service";

import { spotifySession } from "../services/session.service";

export async function login() {
  const data = await loginWithSpotify();

  spotifySession.setServer(data.server);
  spotifySession.setSession(data.result);

  await saveSpotifyRefreshToken(data.result.refreshToken);

  return {
    token: data.result.token,
    expiry: data.result.expiry,
  };
}

export async function restoreSession() {
  if (spotifySession.isValid()) return true;

  const session = await refreshSpotifySession();

  if (!session) {
    spotifySession.clear();
    return false;
  }

  spotifySession.setSession(session);

  return true;
}

export async function logout() {
  spotifySession.closeServer();
  spotifySession.clear();

  await deleteSpotifyRefreshToken();
}

export async function validateSession() {
  return validateSpotifySession(
    spotifySession.accessToken,
    spotifySession.expiresAt,
  );
}

export function getAccessToken() {
  return spotifySession.getAccessToken();
}

export async function getProfile() {
  const token = spotifySession.getAccessToken();

  if (!token) {
    throw new Error("Spotify session is not authenticated.");
  }

  return getSpotifyProfile(token);
}

export async function searchTracks(
  _event: Electron.IpcMainInvokeEvent,
  query: string,
) {
  return searchSpotify(
    spotifySession.accessToken,
    spotifySession.expiresAt,
    query,
  );
}

export async function getPlaylist(
  _event: Electron.IpcMainInvokeEvent,
  playlistId: string,
) {
  return getSpotifyPlaylist(
    spotifySession.accessToken,
    spotifySession.expiresAt,
    playlistId,
  );
}

export async function getAlbum(
  _event: Electron.IpcMainInvokeEvent,
  albumId: string,
) {
  return getSpotifyAlbum(
    spotifySession.accessToken,
    spotifySession.expiresAt,
    albumId,
  );
}

export async function getArtist(
  _event: Electron.IpcMainInvokeEvent,
  artistId: string,
) {
  return getSpotifyArtist(
    spotifySession.accessToken,
    spotifySession.expiresAt,
    artistId,
  );
}

export async function getArtistAlbums(
  _event: Electron.IpcMainInvokeEvent,
  artistId: string,
) {
  return getSpotifyArtistAlbums(
    spotifySession.accessToken,
    spotifySession.expiresAt,
    artistId,
  );
}

export async function getArtistTracks(
  _event: Electron.IpcMainInvokeEvent,
  artistId: string,
  artistName: string,
) {
  return getSpotifyArtistTracks(
    spotifySession.accessToken,
    spotifySession.expiresAt,
    artistId,
    artistName,
  );
}
