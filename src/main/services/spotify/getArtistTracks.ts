import type { Track } from "../../types/spotify";

interface SpotifySearchTrack {
  id: string;
  name: string;
  uri: string;
  duration_ms: number;
  artists: {
    id: string;
    name: string;
  }[];
  album: {
    id: string;
    name: string;
    images: {
      url: string;
    }[];
  };
}

interface SpotifySearchResponse {
  tracks: {
    items: SpotifySearchTrack[];
    next: string | null;
  };
}

export async function getSpotifyArtistTracks(
  accessToken: string | null,
  expiresAt: number,
  artistId: string,
  artistName: string,
) {
  if (!accessToken || Date.now() >= expiresAt) {
    throw new Error("Spotify session expired. Please reconnect.");
  }

  const headers = {
    Authorization: `Bearer ${accessToken}`,
  };

  let nextUrl: string | null = (() => {
    const params = new URLSearchParams({
      q: `artist:${artistName}`,
      type: "track",
    });

    return `https://api.spotify.com/v1/search?${params}`;
  })();

  const tracks: Track[] = [];
  const seenTracks = new Set<string>();

  while (nextUrl) {
    const response = await fetch(nextUrl, { headers });

    if (!response.ok) {
      throw new Error(
        `Failed to search Spotify artist tracks: ${response.status}`,
      );
    }

    const page = (await response.json()) as SpotifySearchResponse;

    for (const item of page.tracks.items ?? []) {
      if (!item.id || seenTracks.has(item.id)) continue;

      const belongsToArtist = item.artists.some(
        (artist) => artist.id === artistId,
      );

      if (!belongsToArtist) continue;

      seenTracks.add(item.id);

      tracks.push({
        id: item.id,
        title: item.name,
        artist: item.artists.map((artist) => artist.name).join(", "),
        album: item.album.name,
        albumId: item.album.id,
        cover: item.album.images?.[0]?.url ?? "",
        duration: item.duration_ms,
        spotifyUri: item.uri,
      });
    }

    nextUrl = page.tracks.next;
  }

  return tracks;
}
