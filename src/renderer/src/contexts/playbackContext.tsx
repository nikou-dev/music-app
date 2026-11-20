import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { useSpotifyPlayer } from "@/hooks/useSpotifyPlayer";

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

interface PlaybackContextType {
  track: Track | null;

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

export function PlaybackProvider({ children }: PlaybackProviderProps) {
  const spotify = useSpotifyPlayer();

  const [track, setTrack] = useState<Track | null>(null);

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
