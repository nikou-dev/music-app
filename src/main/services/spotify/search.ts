import type {
  SpotifyTrack,
  SpotifyAlbum,
  SpotifyArtist,
  SpotifyPlaylist,
} from "../../types/spotify";

export async function searchSpotify(
  spotifyAccessToken: string | null,
  spotifyAccessTokenExpiresAt: number,
  query: string,
) {
  if (!query.trim()) {
    return {
      tracks: [],
      artists: [],
      albums: [],
      playlists: [],
    };
  }

  if (!spotifyAccessToken || Date.now() >= spotifyAccessTokenExpiresAt) {
    throw new Error("Spotify session expired. Please reconnect.");
  }

  const params = new URLSearchParams({
    q: query.trim(),
    type: "track,artist,playlist,album",
    limit: "10",
  });

  const response = await fetch(`https://api.spotify.com/v1/search?${params}`, {
    headers: {
      Authorization: `Bearer ${spotifyAccessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error(`Spotify search failed: ${response.status}`);
  }

  const data = (await response.json()) as {
    tracks: { items: SpotifyTrack[] };
    artists: { items: SpotifyArtist[] };
    albums: { items: SpotifyAlbum[] };
    playlists: { items: SpotifyPlaylist[] };
  };

  return {
    tracks: (data.tracks?.items ?? [])
      .filter((track) => track && track.id)
      .map((track) => ({
        id: track.id,
        title: track.name ?? "Unknown track",
        artist: (track.artists ?? [])
          .filter(Boolean)
          .map((artist) => artist.name)
          .join(", "),
        artistId: track.artists?.[0]?.id ?? "",
        album: track.album?.name ?? "Unknown album",
        albumId: track.album?.id ?? "",
        cover: track.album?.images?.[0]?.url ?? "",
        duration: track.duration_ms ?? 0,
        uri: track.uri,
      })),

    artists: (data.artists?.items ?? [])
      .filter((artist) => artist && artist.id)
      .map((artist) => ({
        id: artist.id,
        title: artist.name ?? "Unknown artist",
        cover: artist.images?.[0]?.url ?? "",
        uri: artist.uri,
      })),

    albums: (data.albums?.items ?? [])
      .filter((album) => album && album.id)
      .map((album) => ({
        id: album.id,
        title: album.name ?? "Unknown album",
        artist: (album.artists ?? [])
          .filter(Boolean)
          .map((artist) => artist.name)
          .join(", "),
        artistId: album.artists?.[0]?.id ?? "",
        cover: album.images?.[0]?.url ?? "",
        uri: album.uri,
      })),

    playlists: (data.playlists?.items ?? [])
      .filter((playlist) => playlist && playlist.id)
      .map((playlist) => ({
        id: playlist.id,
        title: playlist.name ?? "Unknown playlist",
        owner: playlist.owner?.display_name ?? "Unknown",
        cover: playlist.images?.[0]?.url ?? "",
        uri: playlist.uri,
      })),
  };
}
