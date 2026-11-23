import type { LyricsResponse } from "./lyrics";
import type { StoredPlaylist } from "@/utils/playlistHandler";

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
        search: (query: string) => Promise<SpotifySearchResults>;
        getPlaylist: (
          playlistId: string,
        ) => Promise<Omit<StoredPlaylist, "id">>;
        getAlbum: (albumId: string) => Promise<SpotifyAlbumDetails>;
        getArtist: (artistId: string) => Promise<SpotifyArtist>;
        getArtistAlbums: (artistId: string) => Promise<SpotifyArtistAlbum[]>;
        getArtistTracks: (
          artistId: string,
          artistName: string,
        ) => Promise<Track[]>;
      };
      lyrics: {
        fetch: (trackId: string) => Promise<LyricsResponse | null>;
        openLyricsWindow: () => Promise<void>;
        closeLyricsWindow: () => Promise<void>;
      };
      playback: {
        onRefresh: (callback: () => void) => () => void;
      };
      taskbar: {
        onPrevious: (callback: () => void) => () => void;
        onTogglePlayback: (callback: () => void) => () => void;
        onNext: (callback: () => void) => () => void;
        setPlaying: (playing: boolean) => void;
      };
    };
  }
}
