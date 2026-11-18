import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useSpotifyPlayer } from "@/hooks/useSpotifyPlayer";

export interface Track {
  id: string;
  title: string;
  artist: string;
  cover: string;
  src?: string;
  spotifyUri?: string;
  duration: number;
}

interface PlaybackContextType {
  // Track
  track: Track | null;
  setTrack: (track: Track | null) => void;

  // Playback
  audio: HTMLAudioElement | null;
  play: () => Promise<void>;
  pause: () => void;
  togglePlayback: () => void;
  paused: boolean;

  // Volume
  volume: number;
  setVolume: (volume: number) => void;
  muted: boolean;
  setMuted: (muted: boolean) => void;
  toggleMute: () => void;

  // Progress
  progress: number;
  duration: number;
  seek: (time: number) => void;

  // Likes
  liked: boolean;
  setLiked: (liked: boolean) => void;

  likedTracks: SpotifyTrack[];
  isLiked: (trackId: string) => boolean;
  toggleLike: (track: SpotifyTrack) => void;

  spotify: ReturnType<typeof useSpotifyPlayer>;
}

const VOLUME_KEY = "playback-volume";
const MUTED_KEY = "playback-muted";

function getSavedVolume(): number {
  const saved = localStorage.getItem(VOLUME_KEY);

  if (saved === null) return 1;

  const value = Number(saved);

  if (!Number.isFinite(value)) return 1;

  return Math.max(0, Math.min(1, value));
}

function getSavedMuted(): boolean {
  return localStorage.getItem(MUTED_KEY) === "true";
}

const PlaybackContext = createContext<PlaybackContextType | null>(null);

interface PlaybackProviderProps {
  children: ReactNode;
}

export function PlaybackProvider({ children }: PlaybackProviderProps) {
  const spotify = useSpotifyPlayer();

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [track, setTrack] = useState<Track | null>(null);

  const [paused, setPaused] = useState(true);

  const [volume, setVolumeState] = useState(getSavedVolume);
  const [muted, setMutedState] = useState(getSavedMuted);

  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const [liked, setLiked] = useState(false);

  const [likedTracks, setLikedTracks] = useState<SpotifyTrack[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("liked_tracks") ?? "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("liked_tracks", JSON.stringify(likedTracks));
  }, [likedTracks]);

  // Initialize audio element
  useEffect(() => {
    const audio = new Audio();
    audio.volume = volume;
    audio.muted = muted;

    audioRef.current = audio;

    const handlePlay = () => setPaused(false);
    const handlePause = () => setPaused(true);
    const handleTimeUpdate = () => setProgress(audio.currentTime);
    const handleDurationChange = () => setDuration(audio.duration || 0);
    const handleEnded = () => setPaused(true);

    audio.addEventListener("play", handlePlay);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("durationchange", handleDurationChange);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.pause();

      audio.removeEventListener("play", handlePlay);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("durationchange", handleDurationChange);
      audio.removeEventListener("ended", handleEnded);

      audioRef.current = null;
    };
  }, []);

  // Update audio source when track changes
  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.pause();
    setPaused(true);
    setProgress(0);
    setDuration(0);
    setLiked(false);

    if (track) {
      audio.src = track.src as string;
      audio.load();
    } else {
      audio.removeAttribute("src");
      audio.load();
    }
  }, [track]);

  // Sync volume
  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.volume = volume;
  }, [volume]);

  // Sync mute
  useEffect(() => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.muted = muted;
  }, [muted]);

  // Save volume
  useEffect(() => {
    localStorage.setItem(VOLUME_KEY, volume.toString());
  }, [volume]);

  // Save mute status
  useEffect(() => {
    localStorage.setItem(MUTED_KEY, muted.toString());
  }, [muted]);

  // Sync Spotify playback state
  useEffect(() => {
    const state = spotify.state;

    if (!state) return;

    const currentTrack = state.track_window.current_track;

    setTrack({
      id: currentTrack.id,
      title: currentTrack.name,
      artist: currentTrack.artists.map((artist) => artist.name).join(", "),
      cover: currentTrack.album.images[0]?.url ?? "",
      spotifyUri: currentTrack.uri,
      duration: state.duration / 1000,
    });

    setPaused(state.paused);
    setProgress(state.position / 1000);
    setDuration(state.duration / 1000);
  }, [spotify.state]);

  const play = async () => {
    const audio = audioRef.current;

    if (!audio || !track) return;

    await audio.play();
  };

  const pause = () => {
    audioRef.current?.pause();
  };

  const togglePlayback = () => {
    if (paused) {
      void play();
      return;
    }

    pause();
  };

  const setVolume = (value: number) => {
    setVolumeState(Math.max(0, Math.min(1, value)));
  };

  const setMuted = (value: boolean) => {
    setMutedState(value);
  };

  const toggleMute = () => {
    setMutedState((previous) => !previous);
  };

  const seek = (time: number) => {
    const audio = audioRef.current;

    if (!audio) return;

    audio.currentTime = Math.max(0, Math.min(time, audio.duration || 0));
    setProgress(audio.currentTime);
  };

  const isLiked = (trackId: string) => {
    return likedTracks.some((track) => track.id === trackId);
  };

  const toggleLike = (track: SpotifyTrack) => {
    setLikedTracks((prev) => {
      if (prev.some((item) => item.id === track.id)) {
        return prev.filter((item) => item.id !== track.id);
      }

      return [...prev, track];
    });
  };

  return (
    <PlaybackContext.Provider
      value={{
        track,
        setTrack,

        audio: audioRef.current,
        play,
        pause,
        togglePlayback,
        paused,

        volume,
        setVolume,
        muted,
        setMuted,
        toggleMute,

        progress,
        duration,
        seek,

        liked,
        setLiked,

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
