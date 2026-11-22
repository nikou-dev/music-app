import { useEffect, useRef, useState } from "react";

import {
  Heart,
  Shuffle,
  SkipBack,
  Play,
  Pause,
  SkipForward,
  Repeat,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

import { usePlayback } from "@/contexts/playbackContext";
import { useContent } from "@/contexts/contentProvider";

import { Lyrics } from "@/components/main/lyrics";
import { AnimatedBackground } from "./animated-background";

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  return `${minutes}:${remaining.toString().padStart(2, "0")}`;
}

export function FullscreenPage() {
  const {
    track,
    spotify,
    isLiked,
    toggleLike,
    lyrics,
    nextInQueue,
    previousInQueue,
    shuffleEnabled,
    setShuffleEnabled,
    loopEnabled,
    setLoopEnabled,
  } = usePlayback();

  const { currentPage, setCurrentPage } = useContent();

  const { state, isReady, pause, resume, seek } = spotify;

  const [lyricsSyncKey, setLyricsSyncKey] = useState(0);

  const paused = state?.paused ?? true;
  const positionMs = state?.position ?? 0;
  const durationMs = state?.duration ?? 0;

  const position = positionMs / 1000;
  const duration = durationMs / 1000;

  const liked = track ? isLiked(track.id) : false;

  const updateSync = () => {
    setLyricsSyncKey((key) => key + 1);
  };

  useEffect(() => {
    updateSync();
  }, [track?.id, lyrics]);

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

  const previousPage = useRef(currentPage);

  useEffect(() => {
    const returnedFromLyricsPage =
      previousPage.current === "lyrics" && currentPage !== "lyrics";

    const returnedFromFullscreen =
      previousPage.current === "fullscreen" && currentPage !== "fullscreen";

    previousPage.current = currentPage;

    if (returnedFromLyricsPage || returnedFromFullscreen) {
      updateSync();
    }
  }, [currentPage]);

  return (
    <main className="group fixed inset-0 z-[100] flex h-screen w-screen overflow-hidden bg-[#111] text-white [app-region:drag]">
      <AnimatedBackground
        imageSrc={
          track?.cover ??
          "https://i.scdn.co/image/ab67616d0000b273c435ae51e1d314f3ecea02a0"
        }
      />

      {/* Left: artwork and player */}
      <section className="flex h-full w-[42%] min-w-[320px] flex-col items-center justify-center px-8 py-10">
        <div className="flex w-full max-w-[540px] flex-col items-center scale-[0.96] transition-transform duration-500 ease-out group-hover:scale-100 [app-region:no-drag]">
          {/* Album artwork */}
          <div className="aspect-square w-full overflow-hidden rounded-xl bg-white/[0.04] shadow-2xl">
            <img
              src={track?.cover}
              alt={track?.title ?? "Album artwork"}
              className="h-full w-full object-cover"
            />
          </div>

          {/* Progress */}
          <div className="mt-6 flex w-full items-center gap-3">
            <span className="w-9 shrink-0 text-right text-xs tabular-nums text-white/60">
              {formatTime(position)}
            </span>

            <Slider
              value={[position]}
              max={duration > 0 ? duration : 100}
              step={1}
              onValueChange={handleSeek}
              disabled={!track || duration <= 0}
              className="flex-1 [app-region:no-drag] cursor-pointer"
            />

            <span className="w-9 shrink-0 text-xs tabular-nums text-white/60">
              {formatTime(duration)}
            </span>
          </div>

          {/* Track information */}
          <div className="mt-5 w-full text-center">
            <p className="truncate text-2xl font-bold tracking-tight">
              {track?.title ?? "Not playing"}
            </p>

            <p className="mt-1 truncate text-lg text-white/60">
              {track?.artist ?? ""}
            </p>
          </div>

          {/* Controls */}
          <div className="mt-7 flex w-full items-center justify-between scale-95 translate-y-2 opacity-0 pointer-events-none transition-all duration-300 ease-out group-hover:scale-100 group-hover:translate-y-0 group-hover:opacity-100 group-hover:pointer-events-auto">
            <Button
              variant="ghost"
              size="icon"
              className="size-9 rounded-full text-white/70 hover:bg-white/10 hover:text-white [app-region:no-drag]"
              onClick={() => setShuffleEnabled(!shuffleEnabled)}
              aria-label="Toggle shuffle"
            >
              <Shuffle
                className="size-[19px]"
                color={shuffleEnabled ? "#22C55E" : "#fff"}
              />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="size-10 rounded-full text-white hover:bg-white/10 [app-region:no-drag]"
              disabled={!isReady || !track}
              onClick={() => void previousInQueue().catch(console.error)}
              aria-label="Previous track"
            >
              <SkipBack className="size-5 fill-current" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="size-10 rounded-full text-white hover:bg-white/10 [app-region:no-drag]"
              disabled={!isReady || !track}
              onClick={() => void handlePlayback().catch(console.error)}
              aria-label={paused ? "Play" : "Pause"}
            >
              {paused ? (
                <Play className="size-6 fill-current" />
              ) : (
                <Pause className="size-6 fill-current" />
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="size-10 rounded-full text-white hover:bg-white/10 [app-region:no-drag]"
              disabled={!isReady || !track}
              onClick={() => void nextInQueue().catch(console.error)}
              aria-label="Next track"
            >
              <SkipForward className="size-5 fill-current" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="size-9 rounded-full text-white/70 hover:bg-white/10 hover:text-white [app-region:no-drag]"
              onClick={() => setLoopEnabled(!loopEnabled)}
              aria-label="Toggle repeat"
            >
              <Repeat
                className="size-[19px]"
                color={loopEnabled ? "#22C55E" : "#fff"}
              />
            </Button>
          </div>
          <div className="mt-2 flex w-full items-center justify-center scale-95 translate-y-2 opacity-0 pointer-events-none transition-all duration-300 ease-out group-hover:scale-100 group-hover:translate-y-0 group-hover:opacity-100 group-hover:pointer-events-auto">
            <Button
              variant="ghost"
              size="icon"
              className="size-10 rounded-full text-white/70 hover:bg-white/10 hover:text-white [app-region:no-drag]"
              disabled={!track}
              onClick={() => {
                if (track) toggleLike(track);
              }}
              aria-label={liked ? "Unlike track" : "Like track"}
            >
              <Heart
                className={`size-5 ${liked ? "fill-current text-pink-400" : ""}`}
              />
            </Button>
          </div>
        </div>
      </section>

      {/* Right: synced lyrics */}
      <section className="relative flex h-full min-h-0 min-w-0 flex-1 items-stretch overflow-hidden px-10 py-10 lg:px-16 [app-region:no-drag]">
        {lyrics ? (
          <div className="h-full min-h-0 w-full min-w-0 overflow-hidden">
            <Lyrics
              key={`${track?.id ?? "no-track"}-${lyricsSyncKey}`}
              lyrics={lyrics}
              positionMs={positionMs}
              isPlaying={!paused}
              onSeek={(nextPositionMs) => {
                void seek(nextPositionMs).catch(console.error);
              }}
            />
          </div>
        ) : (
          <div className="flex h-full w-full items-center justify-center text-white/40">
            No lyrics available
          </div>
        )}
      </section>
      <Button
        variant="ghost"
        size="icon"
        className="absolute right-2 top-2 rounded-xl text-white/70 opacity-0 scale-90 translate-y-1 pointer-events-none transition-all duration-300 ease-out group-hover:opacity-100 group-hover:scale-100 group-hover:translate-y-0 group-hover:pointer-events-auto hover:bg-white/10 hover:text-white [app-region:no-drag]"
        onClick={() => {
          if (document.fullscreenElement) {
            void document.exitFullscreen();
          }

          setCurrentPage("playlist");
        }}
        aria-label="Exit fullscreen"
        title="Exit fullscreen"
      >
        <X />
      </Button>
    </main>
  );
}
