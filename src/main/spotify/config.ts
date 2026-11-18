import "dotenv/config";

export function getSpotifyConfig() {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const redirectUri = process.env.SPOTIFY_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    throw new Error(
      "Missing SPOTIFY_CLIENT_ID or SPOTIFY_REDIRECT_URI in .env",
    );
  }

  const parsedRedirectUri = new URL(redirectUri);

  return {
    clientId,
    redirectUri,
    redirectUrl: parsedRedirectUri,
  };
}
