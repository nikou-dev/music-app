import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import {
  X,
  Heart,
  Shuffle,
  SkipBack,
  Play,
  Pause,
  SkipForward,
  Repeat,
  PictureInPicture2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

import { usePlayback } from "@/contexts/playbackContext";

import { getCoverColor } from "@/lib/cover-color";

import { Lyrics } from "@/components/main/lyrics";
import type { LyricsBody } from "@/types/lyrics";

interface PictureInPictureProps {
  lyrics?: LyricsBody | null;
}

interface DocumentPictureInPictureAPI {
  requestWindow: (options: {
    width: number;
    height: number;
  }) => Promise<Window>;
}

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  return `${minutes}:${remaining.toString().padStart(2, "0")}`;
}

export function PictureInPicture({ lyrics }: PictureInPictureProps) {
  const { track, spotify, isLiked, toggleLike } = usePlayback();

  const { state, isReady, pause, resume, previousTrack, nextTrack, seek } =
    spotify;

  const [pipWindow, setPipWindow] = useState<Window | null>(null);
  const [coverColor, setCoverColor] = useState("#241112");

  const paused = state?.paused ?? true;
  const position = (state?.position ?? 0) / 1000;
  const duration = (state?.duration ?? 0) / 1000;

  const liked = track ? isLiked(track.id) : false;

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
    return () => {
      pipWindow?.close();
    };
  }, [pipWindow]);

  const openPiP = async () => {
    try {
      const pip = await window.documentPictureInPicture.requestWindow({
        width: 400,
        height: 400,
        preferInitialWindowPlacement: true,
      });

      console.log("PiP created:", {
        closed: pip.closed,
        innerWidth: pip.innerWidth,
        innerHeight: pip.innerHeight,
        outerWidth: pip.outerWidth,
        outerHeight: pip.outerHeight,
      });

      pip.addEventListener("pagehide", () => {
        console.error("PiP received pagehide");
      });

      pip.document.body.innerHTML = `
      <body style="margin:0;background:#181818;color:white">
        <div style="padding:40px;font:20px Arial">
          PiP is working!
        </div>
      </body>
    `;

      setTimeout(() => {
        console.log("PiP after 1 second:", {
          closed: pip.closed,
          innerWidth: pip.innerWidth,
          innerHeight: pip.innerHeight,
        });
      }, 1000);
    } catch (error) {
      console.error("PiP error:", error);
    }
  };

  const handlePlayback = async () => {
    if (!isReady || !track) return;

    if (paused) {
      await resume();
    } else {
      await pause();
    }
  };

  const handleSeek = (value: number[]) => {
    void seek((value[0] ?? 0) * 1000).catch(console.error);
  };

  const miniPlayer = pipWindow
    ? createPortal(
        <div className="group relative flex h-screen w-screen flex-col overflow-hidden bg-[#151515] text-white">
          {/* Artwork background */}
          <div
            className="absolute inset-0 scale-110 bg-cover bg-center opacity-70 blur-2xl"
            style={{
              backgroundImage: track?.cover
                ? `url("${track.cover}")`
                : undefined,
            }}
          />

          {/* Dynamic colour overlay */}
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(
                145deg,
                ${coverColor}cc 0%,
                #151515a8 55%,
                #080808ed 100%
              )`,
            }}
          />

          {/* Additional dark overlay */}
          <div className="absolute inset-0 bg-black/25" />

          {/* Close button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => pipWindow.close()}
            className="absolute right-3 top-3 z-30 size-8 rounded-full bg-black/15 text-white/70 opacity-0 transition-opacity hover:bg-black/30 hover:text-white group-hover:opacity-100"
            aria-label="Close Picture-in-Picture"
          >
            <X className="size-4" />
          </Button>

          {/* Lyrics */}
          <div className="relative z-10 flex min-h-0 flex-1 items-center overflow-hidden px-5 pt-8">
            {lyrics ? (
              <div className="h-full max-h-full w-full overflow-hidden">
                <Lyrics
                  lyrics={lyrics}
                  positionMs={state?.position ?? 0}
                  isPlaying={!paused}
                  onSeek={(positionMs) => {
                    void seek(positionMs).catch(console.error);
                  }}
                />
              </div>
            ) : (
              <div className="flex w-full items-center justify-center text-sm text-white/40">
                No lyrics available
              </div>
            )}
          </div>

          {/* Bottom player */}
          <div className="relative z-20 shrink-0 px-5 pb-4">
            {/* Track information */}
            <div className="mb-3 min-w-0">
              <p className="truncate text-sm font-bold">
                {track?.title ?? "No track selected"}
              </p>

              <p className="truncate text-xs text-white/70">
                {track?.artist ?? "Unknown artist"}
              </p>
            </div>

            {/* Progress */}
            <div className="flex items-center gap-2">
              <Slider
                value={[position]}
                min={0}
                max={duration || 1}
                step={1}
                onValueChange={handleSeek}
                disabled={!isReady || duration === 0}
                className="w-full cursor-pointer [&>span:first-child]:!bg-white/30 [&>span:first-child>span]:!bg-white"
              />
            </div>

            <div className="mt-1 flex justify-between text-[10px] tabular-nums text-white/65">
              <span>{formatTime(position)}</span>
              <span>{formatTime(duration)}</span>
            </div>

            {/* Controls - visible on hover */}
            <div className="flex h-9 items-center justify-between gap-2 overflow-hidden opacity-0 transition-opacity duration-200 group-hover:opacity-100">
              <Button
                variant="ghost"
                size="icon"
                className="size-8 shrink-0 rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                disabled={!track}
                onClick={() => {
                  if (track) toggleLike(track as any);
                }}
                aria-label={liked ? "Unlike track" : "Like track"}
              >
                <Heart
                  className={`size-[17px] ${
                    liked ? "fill-current text-pink-400" : ""
                  }`}
                />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="size-8 shrink-0 rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                aria-label="Shuffle"
              >
                <Shuffle className="size-4" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="size-8 shrink-0 rounded-full text-white hover:bg-white/10"
                disabled={!isReady || !track}
                onClick={() => void previousTrack().catch(console.error)}
                aria-label="Previous track"
              >
                <SkipBack className="size-[18px] fill-current" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="size-9 shrink-0 rounded-full text-white hover:bg-white/10"
                disabled={!isReady || !track}
                onClick={() => void handlePlayback().catch(console.error)}
                aria-label={paused ? "Play" : "Pause"}
              >
                {paused ? (
                  <Play className="size-5 fill-current" />
                ) : (
                  <Pause className="size-5 fill-current" />
                )}
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="size-8 shrink-0 rounded-full text-white hover:bg-white/10"
                disabled={!isReady || !track}
                onClick={() => void nextTrack().catch(console.error)}
                aria-label="Next track"
              >
                <SkipForward className="size-[18px] fill-current" />
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="size-8 shrink-0 rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                aria-label="Repeat"
              >
                <Repeat className="size-4" />
              </Button>
            </div>
          </div>
        </div>,
        pipWindow.document.body,
      )
    : null;

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        className="size-8 rounded-sm text-white/70 hover:bg-white/10 hover:text-white"
        onClick={() => void openPiP()}
        aria-label="Picture-in-Picture"
        title="Picture-in-Picture"
      >
        <span className="relative">
          <PictureInPicture2 className="size-[17px]" />
        </span>
      </Button>

      {miniPlayer}
    </>
  );
}
