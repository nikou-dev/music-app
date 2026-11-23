interface SpotifyPlaylistMetadata {
  id: string;
  name: string;
  description: string | null;
  uri: string;
  images: { url: string }[];
  owner: {
    id: string;
    display_name: string | null;
  };
}

interface SpotifyPlaylistItem {
  added_at: string | null;
  item: {
    type: string;
    id: string;
    name: string;
    uri: string;
    duration_ms: number;
    artists: { name: string }[];
    album: {
      name: string;
      images: { url: string }[];
    };
  } | null;
}

interface SpotifyPlaylistItemsResponse {
  items: SpotifyPlaylistItem[];
  next: string | null;
}

export async function getSpotifyPlaylist(
  accessToken: string | null,
  expiresAt: number,
  playlistId: string,
) {
  if (!accessToken || Date.now() >= expiresAt) {
    throw new Error("Spotify session expired. Please reconnect.");
  }

  const headers = {
    Authorization: `Bearer ${accessToken}`,
  };

  const metadataResponse = await fetch(
    `https://api.spotify.com/v1/playlists/${encodeURIComponent(playlistId)}`,
    { headers },
  );

  if (!metadataResponse.ok) {
    throw new Error(
      `Failed to fetch Spotify playlist: ${metadataResponse.status}`,
    );
  }

  const playlist = (await metadataResponse.json()) as SpotifyPlaylistMetadata;

  const tracks: any[] = [];

  let nextUrl: string | null =
    `https://api.spotify.com/v1/playlists/${encodeURIComponent(playlistId)}/items?limit=50`;

  while (nextUrl) {
    const response = await fetch(nextUrl, { headers });

    if (!response.ok) {
      throw new Error(
        `Failed to fetch Spotify playlist items: ${response.status}`,
      );
    }

    const page = (await response.json()) as SpotifyPlaylistItemsResponse;

    for (const entry of page.items ?? []) {
      const item = entry.item;

      if (!item || item.type !== "track" || !item.id || !item.album) {
        continue;
      }

      tracks.push({
        id: item.id,
        title: item.name,
        artist: (item.artists ?? []).map((artist) => artist.name).join(", "),
        cover: item.album.images?.[0]?.url ?? "",
        duration: item.duration_ms,
        album: item.album.name,
        spotifyUri: item.uri,
        dateAdded: entry.added_at ?? undefined,
      });
    }

    nextUrl = page.next;
  }

  return {
    spotifyId: playlist.id,
    spotifyUri: playlist.uri,
    name: playlist.name,
    description: playlist.description ?? "",
    icon: playlist.images?.[0]?.url ?? "",
    creatorId: playlist.owner.id,
    creatorName: playlist.owner.display_name ?? "Unknown",
    tracks,
  };
}
