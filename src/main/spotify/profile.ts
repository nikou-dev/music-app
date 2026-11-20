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
    throw new Error("Spotify session expired. Please reconnect.");
  }

  const response = await fetch("https://api.spotify.com/v1/me", {
    headers: {
      Authorization: `Bearer ${spotifyAccessToken}`,
    },
  });

  if (!response.ok) {
    const retryAfter = response.headers.get("Retry-After");
    const body = await response.text();

    throw new Error(
      `Spotify profile failed: ${response.status} ${response.statusText}. ` +
        `Retry-After: ${retryAfter ?? "N/A"}. Response: ${body}`,
    );
  }

  return response.json() as Promise<SpotifyUser>;
}
