import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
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
  artistIds: string[];
  cover: string;
  duration: number;
  album: string;
  spotifyUri?: string;
  albumId?: string;
  dateAdded?: string;
}

export interface LikedTrack extends Track {}

interface PlaybackQueueState {
  tracks: Track[];
  index: number;
  playlistId: string | null;
}

interface SavedQueue {
  tracks: Track[];
  index: number;
  playlistId: string | null;
}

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

  queue: Track[];
  queueIndex: number;
  queuePlaylistId: string | null;

  playQueue: (
    tracks: Track[],
    startIndex?: number,
    playlistId?: string | null,
  ) => Promise<void>;

  nextInQueue: () => Promise<void>;
  previousInQueue: () => Promise<void>;

  addToQueue: (track: Track) => void;
  playNext: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  shuffleQueue: () => void;

  shuffleEnabled: boolean;
  setShuffleEnabled: (enabled: boolean) => void;

  loopEnabled: boolean;
  setLoopEnabled: (enabled: boolean) => void;
}

const PlaybackContext = createContext<PlaybackContextType | null>(null);

interface PlaybackProviderProps {
  children: ReactNode;
}

const QUEUE_STORAGE_KEY = "playback_queue";
const LYRICS_CACHE_KEY = "lyrics_cache";
const LYRICS_CACHE_DURATION = 30 * 24 * 60 * 60 * 1000;

function getSavedQueue(): PlaybackQueueState {
  try {
    const stored = localStorage.getItem(QUEUE_STORAGE_KEY);

    if (!stored) {
      return { tracks: [], index: -1, playlistId: null };
    }

    const parsed: SavedQueue = JSON.parse(stored);

    if (
      !Array.isArray(parsed.tracks) ||
      !Number.isInteger(parsed.index) ||
      parsed.index < 0 ||
      parsed.index >= parsed.tracks.length
    ) {
      return { tracks: [], index: -1, playlistId: null };
    }

    return {
      tracks: parsed.tracks,
      index: parsed.index,
      playlistId: parsed.playlistId ?? null,
    };
  } catch {
    return { tracks: [], index: -1, playlistId: null };
  }
}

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

  const previousPlaybackRef = useRef<{
    trackId: string | null;
    position: number;
    paused: boolean;
  }>({
    trackId: null,
    position: 0,
    paused: true,
  });

  const lastPreviousClickRef = useRef(0);

  const [shuffleEnabled, setShuffleEnabled] = useState(false);
  const [loopEnabled, setLoopEnabled] = useState(false);

  const shuffleOrderRef = useRef<number[]>([]);
  const shufflePositionRef = useRef(0);
  const shuffleHistoryRef = useRef<number[]>([]);

  const [queueState, setQueueState] =
    useState<PlaybackQueueState>(getSavedQueue);

  const pendingTrackIdRef = useRef<string | null>(null);
  const completedIndexRef = useRef<number>(-1);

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

  const generateShuffleOrder = useCallback(
    (length: number, currentIndex: number) => {
      const order = Array.from({ length }, (_, index) => index).filter(
        (index) => index !== currentIndex,
      );

      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [order[i], order[j]] = [order[j], order[i]];
      }

      shuffleOrderRef.current = [currentIndex, ...order];
      shufflePositionRef.current = 0;
      shuffleHistoryRef.current = [];
    },
    [],
  );
  useEffect(() => {
    const savedQueue: SavedQueue = {
      tracks: queueState.tracks,
      index: queueState.index,
      playlistId: queueState.playlistId,
    };

    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(savedQueue));
  }, [queueState]);

  useEffect(() => {
    return window.electronAPI.playback.onRefresh(() => {
      void spotify.refreshPlayback();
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
      artistIds: currentTrack.artists.map((artist: any) =>
        artist.uri.replace("spotify:artist:", ""),
      ),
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

  // Synchronize queue index with Spotify playback.
  useEffect(() => {
    const currentTrackId = spotify.state?.track_window.current_track.id;

    if (!currentTrackId) return;

    // Wait for a requested track to become active.
    if (pendingTrackIdRef.current) {
      if (pendingTrackIdRef.current === currentTrackId) {
        pendingTrackIdRef.current = null;
      }

      return;
    }

    const index = queueState.tracks.findIndex(
      (item) => item.id === currentTrackId,
    );

    if (index !== -1 && index !== queueState.index) {
      setQueueState((previous) => ({
        ...previous,
        index,
      }));
    }
  }, [spotify.state, queueState.tracks, queueState.index]);

  const nextInQueue = useCallback(async () => {
    const { tracks, index } = queueState;

    if (tracks.length === 0) return;

    if (loopEnabled) {
      const currentTrack = tracks[index];

      if (!currentTrack) return;

      completedIndexRef.current = -1;
      pendingTrackIdRef.current = currentTrack.id;

      await spotify.playTrack(currentTrack.id);
      return;
    }

    let nextIndex: number;

    if (shuffleEnabled && tracks.length > 1) {
      if (shuffleOrderRef.current.length !== tracks.length) {
        generateShuffleOrder(tracks.length, index);
      }

      if (shufflePositionRef.current >= shuffleOrderRef.current.length - 1) {
        generateShuffleOrder(tracks.length, index);
      }

      shuffleHistoryRef.current.push(index);
      shufflePositionRef.current++;

      nextIndex = shuffleOrderRef.current[shufflePositionRef.current];
    } else {
      nextIndex = (index + 1) % tracks.length;
    }

    const nextTrack = tracks[nextIndex];

    completedIndexRef.current = -1;
    pendingTrackIdRef.current = nextTrack.id;

    setQueueState((previous) => ({
      ...previous,
      index: nextIndex,
    }));

    await spotify.playTrack(nextTrack.id);
  }, [queueState, shuffleEnabled, loopEnabled, spotify, generateShuffleOrder]);

  const previousInQueue = useCallback(async () => {
    const { tracks, index } = queueState;

    if (tracks.length === 0) return;

    const now = Date.now();
    const isSecondClick = now - lastPreviousClickRef.current < 1000;

    lastPreviousClickRef.current = now;

    const currentTrack = tracks[index];

    if (!currentTrack) return;

    // First click restarts the current track if playback is past 3 seconds.
    if (!isSecondClick && spotify.state && spotify.state.position > 3000) {
      completedIndexRef.current = -1;
      pendingTrackIdRef.current = currentTrack.id;

      await spotify.playTrack(currentTrack.id);
      return;
    }

    if (loopEnabled) {
      completedIndexRef.current = -1;
      pendingTrackIdRef.current = currentTrack.id;

      await spotify.playTrack(currentTrack.id);
      return;
    }

    let previousIndex: number;

    if (shuffleEnabled && shuffleHistoryRef.current.length > 0) {
      previousIndex = shuffleHistoryRef.current.pop()!;

      const position = shuffleOrderRef.current.indexOf(previousIndex);

      if (position !== -1) {
        shufflePositionRef.current = position;
      }
    } else if (shuffleEnabled && tracks.length > 1) {
      return;
    } else {
      previousIndex = (index - 1 + tracks.length) % tracks.length;
    }

    const previousTrack = tracks[previousIndex];

    completedIndexRef.current = -1;
    pendingTrackIdRef.current = previousTrack.id;

    setQueueState((previous) => ({
      ...previous,
      index: previousIndex,
    }));

    await spotify.playTrack(previousTrack.id);
  }, [queueState, shuffleEnabled, loopEnabled, spotify]);

  // Automatically advance when the current track finishes.
  useEffect(() => {
    const state = spotify.state;

    if (!state || queueState.index < 0) return;
    if (queueState.tracks.length === 0) return;

    const currentTrackId = state.track_window.current_track.id;
    const previous = previousPlaybackRef.current;

    const sameTrack = previous.trackId === currentTrackId;

    const reachedEnd =
      sameTrack &&
      !previous.paused &&
      state.paused &&
      previous.position >= state.duration - 1500;

    previousPlaybackRef.current = {
      trackId: currentTrackId,
      position: state.position,
      paused: state.paused,
    };

    // Allow another completion after playback has restarted.
    if (!state.paused && state.position < 1500) {
      completedIndexRef.current = -1;
    }

    if (!reachedEnd) return;
    if (completedIndexRef.current === queueState.index) return;

    completedIndexRef.current = queueState.index;

    if (loopEnabled) {
      pendingTrackIdRef.current = currentTrackId;

      void spotify.playTrack(currentTrackId).catch((error) => {
        console.error("Failed to restart current track:", error);
      });

      return;
    }

    void nextInQueue().catch((error) => {
      console.error("Failed to advance playback queue:", error);
    });
  }, [
    spotify.state,
    spotify.playTrack,
    queueState.index,
    queueState.tracks.length,
    loopEnabled,
    nextInQueue,
  ]);

  // Fetch lyrics when the current track starts playing.
  useEffect(() => {
    const trackId = track?.id;

    if (!trackId) return;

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
        return { source: lyrics.source };
      }

      return null;
    }

    const cachedLyrics = getCachedLyrics(trackId);

    if (cachedLyrics) {
      setLyrics(cachedLyrics);
      setLyricsUploader(getLyricsUploader(cachedLyrics));
      setLyricsLoading(false);
      setLyricsError(null);
      return;
    }

    let cancelled = false;

    const fetchLyrics = async () => {
      setLyricsLoading(true);
      setLyricsError(null);

      try {
        const response = await window.electronAPI.lyrics.fetch(trackId);

        if (cancelled) return;

        if (!response) {
          throw new Error("No lyrics available for this track.");
        }

        const result = response.Body;

        saveCachedLyrics(trackId, result);

        setLyrics(result);
        setLyricsUploader(getLyricsUploader(result));
      } catch (error) {
        if (cancelled) return;

        console.error("Failed to fetch lyrics:", error);

        setLyricsError(
          error instanceof Error ? error.message : "Failed to fetch lyrics.",
        );
      } finally {
        if (!cancelled) {
          setLyricsLoading(false);
        }
      }
    };

    void fetchLyrics();

    return () => {
      cancelled = true;
    };
  }, [track?.id]);

  useEffect(() => {
    const unsubscribePrevious = window.electronAPI.taskbar.onPrevious(() => {
      void previousInQueue();
    });

    const unsubscribeToggle = window.electronAPI.taskbar.onTogglePlayback(
      () => {
        if (spotify.state?.paused) {
          void spotify.resume();
        } else {
          void spotify.pause();
        }
      },
    );

    const unsubscribeNext = window.electronAPI.taskbar.onNext(() => {
      void nextInQueue();
    });

    return () => {
      unsubscribePrevious();
      unsubscribeToggle();
      unsubscribeNext();
    };
  }, [
    previousInQueue,
    nextInQueue,
    spotify.state,
    spotify.resume,
    spotify.pause,
  ]);

  useEffect(() => {
    window.electronAPI.taskbar.setPlaying(
      Boolean(spotify.state && !spotify.state.paused),
    );
  }, [spotify.state?.paused]);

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

  const playQueue = async (
    tracks: Track[],
    startIndex = 0,
    playlistId: string | null = null,
  ) => {
    if (!tracks.length) return;

    if (startIndex < 0 || startIndex >= tracks.length) {
      return;
    }

    if (shuffleEnabled) {
      generateShuffleOrder(tracks.length, startIndex);
    } else {
      shuffleOrderRef.current = [];
      shufflePositionRef.current = 0;
      shuffleHistoryRef.current = [];
    }

    const selectedTrack = tracks[startIndex];

    completedIndexRef.current = -1;
    pendingTrackIdRef.current = selectedTrack.id;

    setQueueState({
      tracks,
      index: startIndex,
      playlistId,
    });

    setPlayingPlaylistId(playlistId);

    try {
      await spotify.playTrack(selectedTrack.id);
    } catch (error) {
      pendingTrackIdRef.current = null;
      throw error;
    }
  };

  const addToQueue = (track: Track) => {
    setQueueState((previous) => ({
      ...previous,
      tracks: [...previous.tracks, track],
    }));
  };

  const playNext = (track: Track) => {
    setQueueState((previous) => {
      const insertIndex = previous.index + 1;

      const tracks = [...previous.tracks];

      tracks.splice(insertIndex, 0, track);

      return {
        ...previous,
        tracks,
      };
    });
  };

  const removeFromQueue = (index: number) => {
    setQueueState((previous) => {
      if (index < 0 || index >= previous.tracks.length) {
        return previous;
      }

      // Don't remove the currently playing track.
      if (index === previous.index) {
        return previous;
      }

      const tracks = previous.tracks.filter(
        (_, trackIndex) => trackIndex !== index,
      );

      return {
        ...previous,
        tracks,
      };
    });
  };

  const clearQueue = () => {
    setQueueState((previous) => ({
      ...previous,
      tracks: previous.tracks.slice(0, previous.index + 1),
    }));
  };

  const shuffleQueue = () => {
    setQueueState((previous) => {
      if (previous.index < 0) return previous;

      const tracks = [...previous.tracks];

      // Shuffle only upcoming tracks.
      const upcoming = tracks.slice(previous.index + 1);

      for (let i = upcoming.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [upcoming[i], upcoming[j]] = [upcoming[j], upcoming[i]];
      }

      return {
        ...previous,
        tracks: [...tracks.slice(0, previous.index + 1), ...upcoming],
      };
    });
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

        queue: queueState.tracks,
        queueIndex: queueState.index,
        queuePlaylistId: queueState.playlistId,

        shuffleEnabled,
        setShuffleEnabled,

        playQueue,
        nextInQueue,
        previousInQueue,
        addToQueue,
        playNext,
        removeFromQueue,
        clearQueue,
        shuffleQueue,

        setLoopEnabled,
        loopEnabled,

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
