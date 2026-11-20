export async function validateSpotifySession(
  accessToken: string | null,
  expiresAt: number,
): Promise<boolean> {
  if (!accessToken || Date.now() >= expiresAt) {
    return false;
  }

  const response = await fetch("https://api.spotify.com/v1/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (response.status === 401) {
    return false;
  }

  if (response.status === 429) {
    const retryAfter = response.headers.get("Retry-After");

    throw new Error(
      `Spotify rate limited validation. Retry after ${retryAfter ?? "an unspecified interval"} seconds.`,
    );
  }

  if (!response.ok) {
    throw new Error(`Spotify validation failed: ${response.status}`);
  }

  return true;
}
