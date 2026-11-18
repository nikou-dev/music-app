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
  PictureInPicture2,
  Expand,
  VolumeOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

import { usePlayback } from "@/contexts/playback-context";

import { getCoverColor } from "@/lib/cover-color";

interface PlayerFooterProps {
  onNext?: () => void;
  onPrevious?: () => void;
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  return `${minutes}:${remaining.toString().padStart(2, "0")}`;
}

export function PlayerFooter({ onNext, onPrevious }: PlayerFooterProps) {
  let {
    track,
    paused,
    togglePlayback,
    progress,
    duration,
    seek,
    volume,
    setVolume,
    muted,
    toggleMute,
    setMuted,
    liked,
    toggleLike,
  } = usePlayback();

  const [coverColor, setCoverColor] = useState("#241112");

  useEffect(() => {
    // if (!track)
    //   track = {
    //     cover:
    //       "https://i.scdn.co/image/ab67616d0000b273c435ae51e1d314f3ecea02a0",
    //   } as any;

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

  const footerGradient = `linear-gradient(
    90deg,
    ${coverColor} 0%,
    #1a1112 55%,
    #120b0b 100%
  )`;

  const handleProgressChange = (value: number[]) => {
    seek(value[0] ?? 0);
  };

  const handleVolumeChange = (value: number[]) => {
    setVolume((value[0] ?? 0) / 100);

    if (muted) {
      setMuted(false);
    }
  };

  return (
    <footer
      className="z-50 flex h-20 w-full items-center justify-between gap-4 overflow-hidden border-t border-t-white/10 px-3 text-white"
      style={{ background: footerGradient }}
    >
      {/* Track information */}
      <div className="flex w-[30%] min-w-0 items-center gap-3">
        {track?.cover && (
          <img
            src={track.cover}
            className="size-14 shrink-0 rounded-sm object-cover"
          />
        )}

        <div className="flex min-w-0 flex-col">
          <span
            className="cursor-pointer truncate text-sm font-medium"
            onClick={() => console.log("Open album page")}
          >
            {track?.title ?? "No track selected"}
          </span>
          <span
            className="cursor-pointer truncate text-xs text-white/70"
            onClick={() => console.log("Open artist page")}
          >
            {track?.artist ?? "Unknown artist"}
          </span>
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="size-8 rounded-sm shrink-0 text-white/80 hover:bg-white/10 hover:text-white"
          onClick={toggleLike}
          disabled={!track}
        >
          <Heart
            className={`size-[17px] ${liked ? "fill-current text-pink-400" : ""}`}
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
            onClick={onPrevious}
          >
            <SkipBack className="size-[19px] fill-current" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="size-8 rounded-sm text-white hover:bg-white/10"
            onClick={togglePlayback}
            disabled={!track}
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
            onClick={onNext}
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
            className="flex-1 cursor-pointer text-white"
            disabled={!track}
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
        >
          <Mic2 className="size-[18px]" />
        </Button>

        <div className="flex items-center gap-2 px-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-8 rounded-sm text-white/70 hover:bg-white/10 hover:text-white"
            onClick={toggleMute}
          >
            {muted ? (
              <VolumeOff className="size-[18px] shrink-0 text-white/80" />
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
            className="w-[100px] cursor-pointer"
          />
        </div>

        <span className="w-8 text-xs tabular-nums text-white/80">
          {Math.round(volume * 100)}%
        </span>

        <Button
          variant="ghost"
          size="icon"
          className="size-8 rounded-sm text-white/70 hover:bg-white/10 hover:text-white"
        >
          <PictureInPicture2 className="size-[17px]" />
        </Button>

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
