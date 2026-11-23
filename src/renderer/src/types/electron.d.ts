import type { LyricsResponse } from "./lyrics";

export {};

declare global {
  interface Window {
    electronAPI: {
      close: () => Promise<void>;
      minimize: () => Promise<void>;
      maximize: () => Promise<boolean>;

      isMaximized: () => Promise<boolean>;
      onMaximize: (callback: () => void) => void;
      onUnmaximize: (callback: () => void) => void;
      removeMaximizeListeners: () => void;

      spotify: {
        login: () => Promise<{ token: string; expiry: number }>;
        logout: () => Promise<void>;
        restoreSession: () => Promise<boolean>;
        validateSession: () => Promise<boolean>;
        getProfile: () => Promise<SpotifyUser>;
        getAccessToken: () => Promise<string | null>;
        search: (query: string) => Promise<SpotifyTrack[]>;
      };
      lyrics: {
        fetch: (trackId: string) => Promise<LyricsResponse | null>;
        openLyricsWindow: () => Promise<void>;
        closeLyricsWindow: () => Promise<void>;
      };
      playback: {
        onRefresh: (callback: () => void) => () => void;
      };
    };
  }

  interface SpotifyUser {
    id: string;
    display_name: string;
    email?: string;
    images: {
      url: string;
    }[];
  }

  interface SpotifyTrack {
    id: string;
    title: string;
    artist: string;
    album: string;
    cover: string;
    duration: number;
    uri: string;
    albumId?: string;
  }
}
