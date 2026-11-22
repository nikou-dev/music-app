import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { useSpotifyPlayer } from "@/hooks/useSpotifyPlayer";

import type { LyricsBody, LyricsUploader } from "@/types/lyrics";

import {
  DEFAULT_SETTINGS,
  getSettings,
  resetStoredSettings,
  saveSettings,
  type AppSettings,
} from "@/utils/settings";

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

export interface LikedTrack extends Track {}

interface CachedLyrics {
  lyrics: LyricsBody;
  cachedAt: number;
}

interface PlaybackContextType {
  track: Track | null;

  lyrics: LyricsBody | null;
  lyrics_uploader: LyricsUploader | null;
  lyricsLoading: boolean;
  lyricsError: string | null;

  likedTracks: Track[];
  isLiked: (trackId: string) => boolean;
  toggleLike: (track: Track) => void;

  playingPlaylistId: string | null;
  setPlayingPlaylistId: (id: string | null) => void;

  settings: AppSettings;
  updateSettings: (settings: AppSettings) => void;
  resetSettings: () => void;

  spotify: ReturnType<typeof useSpotifyPlayer>;
}

const PlaybackContext = createContext<PlaybackContextType | null>(null);

interface PlaybackProviderProps {
  children: ReactNode;
}

const LYRICS_CACHE_KEY = "lyrics_cache";
const LYRICS_CACHE_DURATION = 30 * 24 * 60 * 60 * 1000;

function isLyricsBody(value: unknown): value is LyricsBody {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "Type" in value &&
    value.Type === "Syllable" &&
    "Content" in value &&
    Array.isArray(value.Content)
  );
}

function getCachedLyrics(trackId: string): LyricsBody | null {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(LYRICS_CACHE_KEY) ?? "{}",
    );

    if (typeof stored !== "object" || stored === null) {
      return null;
    }

    const cache = stored as Record<string, unknown>;
    const entry = cache[trackId];

    if (typeof entry !== "object" || entry === null) {
      return null;
    }

    const cached = entry as Partial<CachedLyrics>;

    if (typeof cached.cachedAt !== "number" || !isLyricsBody(cached.lyrics)) {
      return null;
    }

    if (Date.now() - cached.cachedAt > LYRICS_CACHE_DURATION) {
      delete cache[trackId];
      localStorage.setItem(LYRICS_CACHE_KEY, JSON.stringify(cache));

      return null;
    }

    return cached.lyrics;
  } catch {
    return null;
  }
}

function saveCachedLyrics(trackId: string, lyrics: LyricsBody): void {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(LYRICS_CACHE_KEY) ?? "{}",
    );

    const cache =
      typeof stored === "object" && stored !== null
        ? (stored as Record<string, unknown>)
        : {};

    cache[trackId] = {
      lyrics,
      cachedAt: Date.now(),
    } satisfies CachedLyrics;

    localStorage.setItem(LYRICS_CACHE_KEY, JSON.stringify(cache));
  } catch (error) {
    console.error("Failed to cache lyrics:", error);
  }
}

export function PlaybackProvider({ children }: PlaybackProviderProps) {
  const spotify = useSpotifyPlayer();

  const [track, setTrack] = useState<Track | null>(null);

  const [lyrics, setLyrics] = useState<LyricsBody | null>(null);
  const [lyricsUploader, setLyricsUploader] = useState<LyricsUploader | null>(
    null,
  );
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [lyricsError, setLyricsError] = useState<string | null>(null);

  const [playingPlaylistId, setPlayingPlaylistId] = useState<string | null>(
    () => localStorage.getItem("playing_playlist_id"),
  );

  const [settings, setSettings] = useState<AppSettings>(() => getSettings());

  const [likedTracks, setLikedTracks] = useState<LikedTrack[]>(() => {
    try {
      const stored: unknown = JSON.parse(
        localStorage.getItem("liked_tracks") ?? "[]",
      );

      if (!Array.isArray(stored)) {
        return [];
      }

      return stored.map((item) => ({
        ...item,
        spotifyUri: item.spotifyUri ?? "",
        album: item.album ?? "",
        albumId: item.albumId ?? "",
        releaseDate: item.releaseDate ?? "",
        dateAdded: item.dateAdded ?? "",
      })) as LikedTrack[];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    return window.electronAPI.playback.onRefresh(() => {
      void spotify.refreshPlayback();
      console.log("refresh:", track, lyrics);
    });
  }, [spotify.refreshPlayback]);

  // Persist playing playlist.
  useEffect(() => {
    if (playingPlaylistId) {
      localStorage.setItem("playing_playlist_id", playingPlaylistId);
    } else {
      localStorage.removeItem("playing_playlist_id");
    }
  }, [playingPlaylistId]);

  // Persist liked tracks.
  useEffect(() => {
    localStorage.setItem("liked_tracks", JSON.stringify(likedTracks));
  }, [likedTracks]);

  // Sync liked tracks between application windows.
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== "liked_tracks" || !event.newValue) return;

      try {
        const stored: unknown = JSON.parse(event.newValue);

        if (!Array.isArray(stored)) return;

        setLikedTracks(stored);
      } catch (error) {
        console.error("Failed to sync liked tracks:", error);
      }
    };

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // Persist settings.
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Sync current track from Spotify.
  useEffect(() => {
    const state = spotify.state;

    if (!state) {
      setTrack(null);
      return;
    }

    const currentTrack = state.track_window.current_track;

    setTrack({
      id: currentTrack.id,
      title: currentTrack.name,
      artist: currentTrack.artists.map((artist) => artist.name).join(", "),
      cover: currentTrack.album.images[0]?.url ?? "",
      spotifyUri: currentTrack.uri,
      duration: state.duration,
      album: currentTrack.album.name,
      albumId: currentTrack.album.uri.replace("spotify:album:", ""),
    });
  }, [spotify.state]);

  // Clear lyrics when the current track changes.
  useEffect(() => {
    setLyrics(null);
    setLyricsUploader(null);
    setLyricsError(null);
    setLyricsLoading(false);
  }, [track?.id]);

  // Fetch lyrics when the current track starts playing.
  useEffect(() => {
    const trackId = track?.id;
    const isPlaying = spotify.state && !spotify.state.paused;

    if (!trackId || !isPlaying) {
      return;
    }

    // Use cached lyrics when available.
    const cachedLyrics = getCachedLyrics(trackId);

    if (cachedLyrics) {
      setLyrics(cachedLyrics);
      setLyricsUploader(getLyricsUploader(cachedLyrics));
      setLyricsLoading(false);
      setLyricsError(null);
      return;
    }

    const controller = new AbortController();

    function getLyricsUploader(lyrics: LyricsBody): LyricsUploader | null {
      if (!("source" in lyrics) || !lyrics.source) {
        return null;
      }

      if (lyrics.source === "spicy_lyrics") {
        if (!("UploadAttribution" in lyrics) || !lyrics.UploadAttribution) {
          return null;
        }

        return {
          source: "spicy_lyrics",
          UploadAttribution: lyrics.UploadAttribution,
        };
      }

      if (lyrics.source === "apple_music" || lyrics.source === "spotify") {
        return {
          source: lyrics.source,
        };
      }

      return null;
    }

    const fetchLyrics = async () => {
      setLyricsLoading(true);
      setLyricsError(null);

      try {
        const response = await window.electronAPI.lyrics.fetch(trackId);

        if (!response) {
          throw new Error("No lyrics available for this track.");
        }

        const result = response.Body;

        saveCachedLyrics(trackId, result);

        setLyrics(result);
        setLyricsUploader(getLyricsUploader(result));
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        console.error("Failed to fetch lyrics:", error);

        setLyricsError(
          error instanceof Error ? error.message : "Failed to fetch lyrics.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLyricsLoading(false);
        }
      }
    };

    void fetchLyrics();

    return () => {
      controller.abort();
    };
  }, [track?.id, spotify.state?.paused]);

  const isLiked = (trackId: string) => {
    return likedTracks.some((item) => item.id === trackId);
  };

  const toggleLike = (track: Track) => {
    setLikedTracks((previousTracks) => {
      if (previousTracks.some((item) => item.id === track.id)) {
        return previousTracks.filter((item) => item.id !== track.id);
      }

      return [
        ...previousTracks,
        {
          ...track,
          dateAdded: new Date().toISOString(),
        },
      ];
    });
  };

  const updateSettings = (updatedSettings: AppSettings) => {
    setSettings(updatedSettings);
  };

  const resetSettings = () => {
    resetStoredSettings();
    setSettings(DEFAULT_SETTINGS);
  };

  return (
    <PlaybackContext.Provider
      value={{
        track,
        lyrics,
        lyrics_uploader: lyricsUploader,
        lyricsLoading,
        lyricsError,
        likedTracks,
        isLiked,
        toggleLike,
        playingPlaylistId,
        setPlayingPlaylistId,
        settings,
        updateSettings,
        resetSettings,
        spotify,
      }}
    >
      {children}
    </PlaybackContext.Provider>
  );
}

export function usePlayback() {
  const context = useContext(PlaybackContext);

  if (!context) {
    throw new Error("usePlayback must be used within a PlaybackProvider");
  }

  return context;
}
