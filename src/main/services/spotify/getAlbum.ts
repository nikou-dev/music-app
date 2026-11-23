import type { Track } from "../../types/spotify";

interface SpotifyAlbumResponse {
  id: string;
  name: string;
  release_date: string;
  images: { url: string }[];
  artists: {
    id: string;
    name: string;
  }[];
}

interface SpotifyAlbumTrack {
  id: string;
  name: string;
  uri: string;
  duration_ms: number;
  artists: {
    id: string;
    name: string;
  }[];
}

interface SpotifyAlbumTracksResponse {
  items: SpotifyAlbumTrack[];
  next: string | null;
}

export async function getSpotifyAlbum(
  accessToken: string | null,
  expiresAt: number,
  albumId: string,
) {
  if (!accessToken || Date.now() >= expiresAt) {
    throw new Error("Spotify session expired. Please reconnect.");
  }

  const headers = {
    Authorization: `Bearer ${accessToken}`,
  };

  const albumUrl = `https://api.spotify.com/v1/albums/${encodeURIComponent(albumId)}`;

  const albumResponse = await fetch(albumUrl, { headers });

  if (!albumResponse.ok) {
    throw new Error(`Failed to fetch Spotify album: ${albumResponse.status}`);
  }

  const album = (await albumResponse.json()) as SpotifyAlbumResponse;

  const tracks: Track[] = [];

  let nextUrl: string | null = `${albumUrl}/tracks?limit=50`;

  while (nextUrl) {
    const response = await fetch(nextUrl, { headers });

    if (!response.ok) {
      throw new Error(
        `Failed to fetch Spotify album tracks: ${response.status}`,
      );
    }

    const page = (await response.json()) as SpotifyAlbumTracksResponse;

    for (const item of page.items ?? []) {
      if (!item.id) continue;

      tracks.push({
        id: item.id,
        title: item.name,
        artist: item.artists.map((artist) => artist.name).join(", "),
        album: album.name,
        albumId: album.id,
        cover: album.images?.[0]?.url ?? "",
        duration: item.duration_ms,
        spotifyUri: item.uri,
      });
    }

    nextUrl = page.next;
  }

  return {
    id: album.id,
    name: album.name,
    artist: album.artists.map((artist) => artist.name).join(", "),
    artistId: album.artists[0]?.id ?? "",
    cover: album.images?.[0]?.url ?? "",
    releaseDate: album.release_date,
    tracks,
  };
}
