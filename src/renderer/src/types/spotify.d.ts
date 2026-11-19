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
    setVolume: (volume: number) => Promise<void>;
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

  interface SpotifyPlaybackState {
    paused: boolean;
    position: number;
    duration: number;
    track_window: {
      current_track: {
        id: string;
        uri: string;
        name: string;
        artists: { name: string }[];
        album: {
          name: string;
          images: { url: string }[];
          uri: string;
        };
      };
    };
  }
}
