import type { Track } from "@/contexts/playbackContext";

export type StoredPlaylist = {
  id: string;
  name: string;
  tracks: Track[];
  description?: string;
  icon?: string;

  creatorId?: string;
  creatorName?: string;

  spotifyId?: string;
  spotifyUri?: string;
};

export type PlaylistDetails = {
  name: string;
  description: string;
  icon: string;
};

const PLAYLISTS_KEY = "playlists";

export function saveSpotifyPlaylist(
  imported: Omit<StoredPlaylist, "id">,
): StoredPlaylist[] | null {
  const playlists = getPlaylists();

  if (playlists.some((playlist) => playlist.spotifyId === imported.spotifyId)) {
    return null;
  }

  const playlist: StoredPlaylist = {
    ...imported,
    id: crypto.randomUUID(),
  };

  playlists.push(playlist);

  return savePlaylists(playlists);
}

export function getPlaylists(): StoredPlaylist[] {
  const storedPlaylists = localStorage.getItem(PLAYLISTS_KEY);

  if (!storedPlaylists) {
    return [];
  }

  try {
    return JSON.parse(storedPlaylists) as StoredPlaylist[];
  } catch {
    return [];
  }
}

function savePlaylists(playlists: StoredPlaylist[]): StoredPlaylist[] {
  localStorage.setItem(PLAYLISTS_KEY, JSON.stringify(playlists));

  return playlists;
}

export function getPlaylist(id: string): StoredPlaylist | undefined {
  return getPlaylists().find((playlist) => playlist.id === id);
}

export function createPlaylist(name: string): StoredPlaylist[] | null {
  const trimmedName = name.trim();
  const playlists = getPlaylists();

  if (!trimmedName) {
    return null;
  }

  playlists.push({
    id: crypto.randomUUID(),
    name: trimmedName,
    tracks: [],
  });

  return savePlaylists(playlists);
}

export function deletePlaylist(id?: string | null): StoredPlaylist[] | null {
  if (!id) {
    return null;
  }

  const playlists = getPlaylists();
  const updatedPlaylists = playlists.filter((playlist) => playlist.id !== id);

  if (updatedPlaylists.length === playlists.length) {
    return null;
  }

  return savePlaylists(updatedPlaylists);
}

export function renamePlaylist(
  id: string,
  newName: string,
): StoredPlaylist[] | null {
  const trimmedName = newName.trim();
  const playlists = getPlaylists();

  if (!trimmedName) {
    return null;
  }

  const playlist = playlists.find((item) => item.id === id);

  if (!playlist) {
    return null;
  }

  playlist.name = trimmedName;

  return savePlaylists(playlists);
}

export function updatePlaylistDetails(
  id: string,
  details: PlaylistDetails,
): StoredPlaylist[] | null {
  const playlists = getPlaylists();
  const playlist = playlists.find((item) => item.id === id);

  if (!playlist || !details.name.trim()) {
    return null;
  }

  playlist.name = details.name.trim();
  playlist.description = details.description.trim();
  playlist.icon = details.icon;

  return savePlaylists(playlists);
}

export function addTrackToPlaylist(
  id: string,
  track: Track,
): StoredPlaylist[] | null {
  const playlists = getPlaylists();
  const playlist = playlists.find((item) => item.id === id);

  if (!playlist) {
    return null;
  }

  const trackIndex = playlist.tracks.findIndex((item) => item.id === track.id);

  if (trackIndex !== -1) {
    playlist.tracks.splice(trackIndex, 1);
  } else {
    playlist.tracks.push({
      ...track,
      dateAdded: new Date().toISOString(),
    });
  }

  return savePlaylists(playlists);
}

export function removeTrackFromPlaylist(
  id: string,
  trackId: string,
): StoredPlaylist[] | null {
  const playlists = getPlaylists();
  const playlist = playlists.find((item) => item.id === id);

  if (!playlist) {
    return null;
  }

  const updatedTracks = playlist.tracks.filter((track) => track.id !== trackId);

  if (updatedTracks.length === playlist.tracks.length) {
    return null;
  }

  playlist.tracks = updatedTracks;

  return savePlaylists(playlists);
}
