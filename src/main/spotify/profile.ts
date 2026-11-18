export interface SpotifyUser {
  id: string;
  display_name: string;
  email?: string;
  images: {
    url: string;
  }[];
}

export async function getSpotifyProfile(
  spotifyAccessToken: string | null,
): Promise<SpotifyUser> {
  if (!spotifyAccessToken) {
    spotifyAccessToken = null;
    throw new Error("Spotify session expired. Please reconnect.");
  }

  const response = await fetch("https://api.spotify.com/v1/me", {
    headers: {
      Authorization: `Bearer ${spotifyAccessToken}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to retrieve Spotify profile.");
  }

  return response.json() as Promise<SpotifyUser>;
}
