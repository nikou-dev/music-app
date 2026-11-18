export {};

declare global {
  interface Window {
    electronAPI: {
      close: () => Promise<void>;
      minimize: () => Promise<void>;
      maximize: () => Promise<boolean>;

      spotify: {
        login: () => Promise<{ token: string; expiry: number }>;
        logout: () => Promise<void>;
        restoreSession: () => Promise<boolean>;
        validateSession: () => Promise<boolean>;
        getProfile: () => Promise<SpotifyUser>;
        getAccessToken: () => Promise<string | null>;
        search: (query: string) => Promise<SpotifyTrack[]>;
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
  }
}
