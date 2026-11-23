interface SpotifyArtistAlbum {
  id: string;
  name: string;
  album_type: string;
  release_date: string;
  total_tracks: number;
  images: { url: string }[];
  artists: {
    id: string;
    name: string;
  }[];
}

interface SpotifyArtistAlbumsResponse {
  items: SpotifyArtistAlbum[];
  next: string | null;
}

export async function getSpotifyArtistAlbums(
  accessToken: string | null,
  expiresAt: number,
  artistId: string,
) {
  if (!accessToken || Date.now() >= expiresAt) {
    throw new Error("Spotify session expired. Please reconnect.");
  }

  const headers = {
    Authorization: `Bearer ${accessToken}`,
  };

  const albums: SpotifyArtistAlbum[] = [];
  const seenAlbums = new Set<string>();

  let nextUrl: string | null =
    `https://api.spotify.com/v1/artists/${encodeURIComponent(artistId)}/albums?include_groups=album,single,compilation&limit=10`;

  while (nextUrl) {
    const response = await fetch(nextUrl, { headers });

    if (!response.ok) {
      throw new Error(
        `Failed to fetch Spotify artist albums: ${response.status}`,
      );
    }

    const page = (await response.json()) as SpotifyArtistAlbumsResponse;

    for (const album of page.items ?? []) {
      if (!album.id || seenAlbums.has(album.id)) continue;

      seenAlbums.add(album.id);
      albums.push(album);
    }

    nextUrl = page.next;
  }

  return albums.map((album) => ({
    id: album.id,
    name: album.name,
    type: album.album_type,
    releaseDate: album.release_date,
    totalTracks: album.total_tracks,
    cover: album.images?.[0]?.url ?? "",
    artist: album.artists.map((artist) => artist.name).join(", "),
    artistId: album.artists[0]?.id ?? artistId,
  }));
}
