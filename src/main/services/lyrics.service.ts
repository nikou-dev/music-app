export async function requestLyrics(trackId: string) {
  const requestUrl = `https://api.spicylyrics.org/v1/lyrics/${trackId}`;
  const response = await fetch(requestUrl, {
    headers: {
      Authorization: `Bearer ${process.env.SPICY_LYRICS_KEY}`,
    },
  });

  if (!response.ok) {
    console.error(`Spicy Lyrics request failed: ${response.status}`);
    return null;
  }

  const result = await response.json();
  return result;
}
