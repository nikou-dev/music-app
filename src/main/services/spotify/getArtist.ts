interface SpotifyArtistResponse {
  id: string;
  name: string;
  images: { url: string }[];
  followers: {
    total: number;
  };
  genres: string[];
  uri: string;
  external_urls: {
    spotify: string;
  };
}

export async function getSpotifyArtist(
  accessToken: string | null,
  expiresAt: number,
  artistId: string,
) {
  if (!accessToken || Date.now() >= expiresAt) {
    throw new Error("Spotify session expired. Please reconnect.");
  }

  const response = await fetch(
    `https://api.spotify.com/v1/artists/${encodeURIComponent(artistId)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch Spotify artist: ${response.status}`);
  }

  const artist = (await response.json()) as SpotifyArtistResponse;

  return {
    id: artist.id,
    name: artist.name,
    image: artist.images?.[0]?.url ?? "",
    followers: artist.followers?.total ?? 0,
    genres: artist.genres ?? [],
    spotifyUri: artist.uri,
    spotifyUrl: artist.external_urls.spotify,
  };
}
