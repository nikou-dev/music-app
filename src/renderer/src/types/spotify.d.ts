export {};

declare global {
  interface Window {
    Spotify: {
      Player: new (options: {
        name: string;
        volume?: number;
        getOAuthToken: (callback: (token: string) => void) => void;
      }) => SpotifyPlayer;
    };

    onSpotifyWebPlaybackSDKReady?: () => void;
  }

  interface SpotifyPlayer {
    connect(): Promise<boolean>;
    disconnect(): void;
    pause(): Promise<void>;
    resume(): Promise<void>;
    togglePlay(): Promise<void>;
    seek(positionMs: number): Promise<void>;
    nextTrack(): Promise<void>;
    previousTrack(): Promise<void>;
    volume: number;
    setVolume(volume: number): Promise<void>;
    getCurrentState(): Promise<SpotifyPlaybackState | null>;

    addListener(
      event: "ready",
      callback: (data: { device_id: string }) => void,
    ): void;

    addListener(
      event: "not_ready",
      callback: (data: { device_id: string }) => void,
    ): void;

    addListener(
      event:
        | "initialization_error"
        | "authentication_error"
        | "account_error"
        | "playback_error",
      callback: (data: { message: string }) => void,
    ): void;

    addListener(
      event: "player_state_changed",
      callback: (state: SpotifyPlaybackState | null) => void,
    ): void;
  }

  interface SpotifyUser {
    id: string;
    display_name: string;
    email?: string;
    images: {
      url: string;
    }[];
  }

  interface SpotifyPlaybackState {
    paused: boolean;
    position: number;
    duration: number;
    track_window: {
      current_track: {
        id: string;
        uri: string;
        name: string;
        artists: SpotifyArtist[];
        album: {
          name: string;
          images: { url: string }[];
          uri: string;
        };
      };
    };
  }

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

  export interface SpotifyArtist {
    id: string;
    name: string;
    image: string;
    followers: number;
    genres: string[];
    spotifyUri: string;
    spotifyUrl: string;
  }

  export interface SpotifyArtistAlbum {
    id: string;
    name: string;
    type: string;
    releaseDate: string;
    totalTracks: number;
    cover: string;
    artist: string;
    artistId: string;
  }

  export interface SpotifyAlbumDetails {
    id: string;
    name: string;
    artist: string;
    artistId: string;
    cover: string;
    releaseDate: string;
    tracks: Track[];
  }

  export interface SpotifySearchPlaylist {
    id: string;
    title: string;
    owner: string;
    cover: string;
    uri: string;
  }

  export type SpotifySearchItem =
    | { type: "track"; data: SpotifySearchTrack }
    | { type: "artist"; data: SpotifySearchArtist }
    | { type: "album"; data: SpotifySearchAlbum }
    | { type: "playlist"; data: SpotifySearchPlaylist };
}
