// Spotify API response types

export interface SpotifyArtist {
  id: string;
  name: string;
  uri: string;
  images: {
    url: string;
    width: number | null;
    height: number | null;
  }[];
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  cover: string;
  duration: number;
  album: string;
  spotifyUri?: string;
  albumId?: string;
  dateAdded?: string;
}

export interface SpotifyTrack {
  id: string;
  name: string;
  uri: string;
  duration_ms: number;
  artists: SpotifyArtist[];
  album: {
    id: string;
    name: string;
    uri: string;
    images: {
      url: string;
      width: number | null;
      height: number | null;
    }[];
  };
}

export interface SpotifyAlbum {
  id: string;
  name: string;
  uri: string;
  artists: SpotifyArtist[];
  images: {
    url: string;
    width: number | null;
    height: number | null;
  }[];
}

export interface SpotifyPlaylist {
  id: string;
  name: string;
  uri: string;
  images: {
    url: string;
    width: number | null;
    height: number | null;
  }[];
  owner: {
    display_name: string | null;
  };
}

// Application search result types

export interface SpotifySearchTrack {
  id: string;
  title: string;
  artist: string;
  artistId: string;
  album: string;
  albumId: string;
  cover: string;
  duration: number;
  uri: string;
}

export interface SpotifySearchArtist {
  id: string;
  title: string;
  cover: string;
  uri: string;
}

export interface SpotifySearchAlbum {
  id: string;
  title: string;
  artist: string;
  artistId: string;
  cover: string;
  uri: string;
}

export interface SpotifySearchPlaylist {
  id: string;
  title: string;
  owner: string;
  cover: string;
  uri: string;
}

export interface SpotifySearchResults {
  tracks: SpotifySearchTrack[];
  artists: SpotifySearchArtist[];
  albums: SpotifySearchAlbum[];
  playlists: SpotifySearchPlaylist[];
}

export type SpotifySearchItem =
  | { type: "track"; data: SpotifySearchTrack }
  | { type: "artist"; data: SpotifySearchArtist }
  | { type: "album"; data: SpotifySearchAlbum }
  | { type: "playlist"; data: SpotifySearchPlaylist };
