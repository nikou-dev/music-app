interface SpotifySearchTrack {
  id: string;
  name: string;
  uri: string;
  duration_ms: number;
  artists: {
    name: string;
  }[];
  album: {
    name: string;
    images: {
      url: string;
      width: number;
      height: number;
    }[];
  };
}

export async function searchSpotifyTracks(
  spotifyAccessToken: string | null,
  spotifyAccessTokenExpiresAt: any,
  query: string,
) {
  if (!query.trim()) return [];

  if (!spotifyAccessToken || Date.now() >= spotifyAccessTokenExpiresAt) {
    spotifyAccessToken = null;
    throw new Error("Spotify session expired. Please reconnect.");
  }

  const params = new URLSearchParams({
    q: query.trim(),
    type: "track",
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
    tracks: {
      items: SpotifySearchTrack[];
    };
  };

  return data.tracks.items.map((track) => ({
    id: track.id,
    title: track.name,
    artist: track.artists.map((artist) => artist.name).join(", "),
    album: track.album.name,
    cover: track.album.images[0]?.url ?? "",
    duration: track.duration_ms,
    uri: track.uri,
  }));
}
