import { useEffect, useState } from "react";

import {
  Heart,
  Shuffle,
  SkipBack,
  Play,
  Pause,
  SkipForward,
  Repeat,
  Mic2,
  Volume2,
  Volume1,
  Volume,
  PictureInPicture2,
  Expand,
  VolumeOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

import { usePlayback } from "@/contexts/playbackContext";

import { getCoverColor } from "@/lib/cover-color";

import type { PageType } from "@/App";

import { PictureInPicture } from "@/components/main/pictureInPicture";

interface PlayerFooterProps {
  setCurrentPage: (x: PageType) => void;
  onNext?: () => void;
  onPrevious?: () => void;
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  return `${minutes}:${remaining.toString().padStart(2, "0")}`;
}

export function PlayerFooter({
  setCurrentPage,
  onNext,
  onPrevious,
}: PlayerFooterProps) {
  const { track, isLiked, toggleLike, spotify, lyrics } = usePlayback();

  const liked = track ? isLiked(track.id) : false;

  const {
    isReady,
    state,
    volume,
    pause,
    resume,
    nextTrack,
    previousTrack,
    setVolume,
    seek,
  } = spotify;

  const [coverColor, setCoverColor] = useState("#241112");

  const [previousVolume, setPreviousVolume] = useState(() => {
    const saved = localStorage.getItem("playback-previous-volume");

    if (saved === null) return 0.5;

    const value = Number(saved);

    return Number.isFinite(value) ? Math.max(0.01, Math.min(1, value)) : 0.5;
  });

  const muted = volume === 0;

  const paused = state?.paused ?? true;
  const progress = (state?.position ?? 0) / 1000;
  const duration = (state?.duration ?? 0) / 1000;

  useEffect(() => {
    localStorage.setItem("playback-previous-volume", previousVolume.toString());
  }, [previousVolume]);

  useEffect(() => {
    if (!track?.cover) {
      setCoverColor("#241112");
      return;
    }

    let active = true;

    getCoverColor(track.cover).then((color) => {
      if (active) {
        setCoverColor(color);
      }
    });

    return () => {
      active = false;
    };
  }, [track?.cover]);

  useEffect(() => {
    console.log("Spotify player ready:", isReady);
  }, [isReady]);

  const footerGradient = `linear-gradient(
    90deg,
    ${coverColor} 0%,
    #151515 55%,
    #080808 100%
  )`;

  const handlePlayback = async () => {
    if (!isReady) return;

    if (paused) {
      await resume();
    } else {
      await pause();
    }
  };

  const handleNext = () => {
    if (onNext) {
      onNext();
      return;
    }

    void nextTrack().catch(console.error);
  };

  const handlePrevious = () => {
    if (onPrevious) {
      onPrevious();
      return;
    }

    void previousTrack().catch(console.error);
  };

  const handleProgressChange = (value: number[]) => {
    const position = value[0] ?? 0;

    void seek(position * 1000).catch(console.error);
  };

  const handleVolumeChange = (value: number[]) => {
    const newVolume = (value[0] ?? 0) / 100;

    if (volume > 0) {
      setPreviousVolume(volume);
    }

    void setVolume(newVolume).catch(console.error);
  };

  const handleMute = () => {
    if (muted) {
      void setVolume(previousVolume).catch(console.error);
      return;
    }

    setPreviousVolume(volume);
    void setVolume(0).catch(console.error);
  };

  return (
    <footer
      className="z-50 flex h-20 w-full items-center justify-between gap-4 overflow-hidden border-t border-white/[0.1] px-3 text-white"
      style={{ background: footerGradient }}
    >
      {/* Track information */}
      <div className="flex w-[30%] min-w-0 items-center gap-3">
        {track?.cover && (
          <img
            src={track.cover}
            alt=""
            className="size-14 shrink-0 rounded-sm object-cover"
          />
        )}

        <div className="flex min-w-0 flex-col">
          <span
            className="cursor-pointer truncate text-sm font-medium hover:underline"
            onClick={() => console.log("Open album page")}
          >
            {track?.title ?? "No track selected"}
          </span>

          <span
            className="cursor-pointer truncate text-xs text-white/70 hover:underline"
            onClick={() => console.log("Open artist page")}
          >
            {track?.artist ?? "Unknown artist"}
          </span>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 rounded-xl text-white/80 hover:bg-white/10 hover:text-white"
          onClick={() => {
            if (track) toggleLike(track as any);
          }}
          disabled={!track}
        >
          <Heart
            className={`size-[17px] transition-colors ${
              liked ? "fill-current text-pink-400" : ""
            }`}
          />
        </Button>
      </div>

      {/* Playback controls */}
      <div className="flex w-[40%] max-w-[650px] min-w-0 flex-col items-center gap-1">
        <div className="flex h-7 items-center gap-5">
          <Button
            variant="ghost"
            size="icon"
            className="size-7 rounded-sm text-white/60 hover:bg-white/10 hover:text-white"
          >
            <Shuffle className="size-[17px]" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="size-7 rounded-sm text-white hover:bg-white/10"
            onClick={handlePrevious}
            disabled={!isReady || !track}
          >
            <SkipBack className="size-[19px] fill-current" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="size-8 rounded-sm text-white hover:bg-white/10"
            onClick={() => void handlePlayback().catch(console.error)}
            disabled={!isReady || !track}
          >
            {paused ? (
              <Play className="size-[22px] fill-current" />
            ) : (
              <Pause className="size-[22px] fill-current" />
            )}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="size-7 rounded-sm text-white hover:bg-white/10"
            onClick={handleNext}
            disabled={!isReady || !track}
          >
            <SkipForward className="size-[19px] fill-current" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="size-7 rounded-sm text-white/60 hover:bg-white/10 hover:text-white"
          >
            <Repeat className="size-[17px]" />
          </Button>
        </div>

        {/* Progress */}
        <div className="flex w-full items-center gap-2">
          <span className="w-8 text-right text-[11px] tabular-nums text-white/70">
            {formatTime(progress)}
          </span>

          <Slider
            value={[progress]}
            min={0}
            max={duration || 1}
            step={1}
            onValueChange={handleProgressChange}
            className="w-full cursor-pointer [&>span:first-child]:!bg-white/20 [&>span:first-child>span]:!bg-white"
            disabled={!isReady || duration === 0}
          />

          <span className="w-8 text-[11px] tabular-nums text-white/70">
            {formatTime(duration)}
          </span>
        </div>
      </div>

      {/* Player settings */}
      <div className="flex w-[30%] min-w-0 items-center justify-end gap-1">
        <Button
          variant="ghost"
          size="icon"
          className="size-8 rounded-sm text-white/70 hover:bg-white/10 hover:text-white"
          onClick={() => setCurrentPage("lyrics")}
        >
          <Mic2 className="size-[18px]" />
        </Button>

        <div className="flex items-center gap-2 px-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-8 rounded-sm text-white/70 hover:bg-white/10 hover:text-white"
            onClick={handleMute}
          >
            {muted || volume === 0 ? (
              <VolumeOff className="size-[18px] shrink-0 text-white/80" />
            ) : volume <= 0.33 ? (
              <Volume className="size-[18px] shrink-0 text-white/80" />
            ) : volume <= 0.66 ? (
              <Volume1 className="size-[18px] shrink-0 text-white/80" />
            ) : (
              <Volume2 className="size-[18px] shrink-0 text-white/80" />
            )}
          </Button>

          <Slider
            value={[volume * 100]}
            min={0}
            max={100}
            step={1}
            onValueChange={handleVolumeChange}
            className="w-[100px] cursor-pointer [&>span:first-child]:!bg-white/20 [&>span:first-child>span]:!bg-white"
            disabled={!isReady}
          />
        </div>

        <span className="w-8 text-xs tabular-nums text-white/80">
          {Math.round(volume * 100)}%
        </span>

        {/* <Button
          variant="ghost"
          size="icon"
          className="size-8 rounded-sm text-white/70 hover:bg-white/10 hover:text-white"
        >
          <PictureInPicture2 className="size-[17px]" />
        </Button> */}
        <PictureInPicture lyrics={lyrics} />

        <Button
          variant="ghost"
          size="icon"
          className="size-8 rounded-sm text-white/70 hover:bg-white/10 hover:text-white"
        >
          <Expand className="size-[17px]" />
        </Button>
      </div>
    </footer>
  );
}
