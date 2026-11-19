import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { useSpotifyPlayer } from "@/hooks/useSpotifyPlayer";

export interface Track {
  id: string;
  title: string;
  artist: string;
  cover: string;
  spotifyUri?: string;
  duration: number;
}

export interface LikedTrack extends Track {
  album: string;
  releaseDate: string;
  dateAdded: string;
}

interface PlaybackContextType {
  track: Track | null;

  likedTracks: LikedTrack[];
  isLiked: (trackId: string) => boolean;
  toggleLike: (track: LikedTrack) => void;

  spotify: ReturnType<typeof useSpotifyPlayer>;
}

const PlaybackContext = createContext<PlaybackContextType | null>(null);

interface PlaybackProviderProps {
  children: ReactNode;
}

export function PlaybackProvider({ children }: PlaybackProviderProps) {
  const spotify = useSpotifyPlayer();

  const [track, setTrack] = useState<Track | null>(null);

  const [likedTracks, setLikedTracks] = useState<LikedTrack[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("liked_tracks") ?? "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("liked_tracks", JSON.stringify(likedTracks));
  }, [likedTracks]);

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
      duration: state.duration / 1000,
    });
  }, [spotify.state]);

  const isLiked = (trackId: string) => {
    return likedTracks.some((track) => track.id === trackId);
  };

  const toggleLike = (track: LikedTrack) => {
    setLikedTracks((prev) => {
      if (prev.some((item) => item.id === track.id)) {
        return prev.filter((item) => item.id !== track.id);
      }

      return [
        ...prev,
        {
          ...track,
          dateAdded: new Date().toISOString(),
        },
      ];
    });
  };

  return (
    <PlaybackContext.Provider
      value={{
        track,
        likedTracks,
        isLiked,
        toggleLike,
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
