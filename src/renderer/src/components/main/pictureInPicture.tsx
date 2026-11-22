import { useEffect, useState } from "react";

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

import { Lyrics } from "@/components/main/lyrics";

function formatTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  return `${minutes}:${remaining.toString().padStart(2, "0")}`;
}

/**
 * Button displayed in the main application.
 */
export function PictureInPicture() {
  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-8 rounded-sm text-white/70 hover:bg-white/10 hover:text-white"
      onClick={() => {
        void window.electronAPI.lyrics.openLyricsWindow();
      }}
      aria-label="Picture-in-Picture"
      title="Picture-in-Picture"
    >
      <PictureInPicture2 className="size-[17px]" />
    </Button>
  );
}

/**
 * Content rendered inside the separate Electron lyrics window.
 */
export function PictureInPictureWindow() {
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
  const { state, isReady, pause, resume, seek } = spotify;

  const [lyricsSyncKey, setLyricsSyncKey] = useState(0);

  const paused = state?.paused ?? true;
  const position = (state?.position ?? 0) / 1000;
  const duration = (state?.duration ?? 0) / 1000;

  const liked = track ? isLiked(track.id) : false;

  const updateSync = () => {
    setLyricsSyncKey((key) => key + 1);
  };

  useEffect(() => {
    updateSync();
  }, [track?.id]);

  const handleClose = () => {
    void window.electronAPI.lyrics.closeLyricsWindow();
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

  return (
    <div className="group relative flex h-screen w-screen flex-col overflow-hidden text-white [app-region:drag]">
      {/* Close button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={handleClose}
        className="absolute right-3 top-3 z-30 rounded-full opacity-0 transition-opacity duration-200 group-hover:opacity-100 hover:bg-white/10 [app-region:no-drag]"
      >
        <X className="h-4 w-4" />
      </Button>

      {/* Lyrics */}
      <div className="relative z-10 flex min-h-0 flex-1 items-start overflow-y-auto overflow-x-hidden px-5 pt-8">
        <div className="w-full h-full origin-top transition-transform duration-300 ease-in-out group-hover:scale-100">
          {lyrics ? (
            <div className="h-full max-h-full w-full overflow-hidden [app-region:no-drag]">
              <Lyrics
                key={lyricsSyncKey}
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
      </div>

      {/* Bottom player */}
      <div className="relative z-20 mt-auto shrink-0 px-5 pb-3 [app-region:no-drag]">
        {/* Track information */}
        <div className="mb-2 min-w-0 origin-bottom scale-[0.92] translate-y-1 transition-all duration-300 ease-in-out group-hover:scale-100 group-hover:translate-y-0">
          <p className="truncate text-sm font-semibold">
            {track?.title ?? "Not playing"}
          </p>
          <p className="truncate text-xs text-white/60">
            {track?.artist ?? ""}
          </p>
        </div>

        {/* Progress */}
        <div className="origin-bottom scale-[0.92] translate-y-1 transition-all duration-300 ease-in-out group-hover:scale-100 group-hover:translate-y-0">
          <div className="flex items-center gap-2">
            <Slider
              value={[position]}
              max={duration || 100}
              step={1}
              onValueChange={handleSeek}
              className="flex-1"
            />
          </div>

          <div className="mt-1 flex justify-between text-[10px] text-white/50">
            <span>{formatTime(position)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="flex h-0 items-center justify-between gap-2 overflow-hidden opacity-0 translate-y-2 transition-[height,opacity,transform] duration-300 ease-in-out group-hover:mt-2 group-hover:h-9 group-hover:translate-y-0 group-hover:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 rounded-full text-white/70 hover:bg-white/10 hover:text-white"
            disabled={!track}
            onClick={() => {
              if (track) toggleLike(track);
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
            className="size-7 rounded-sm text-white/60 hover:bg-white/10 hover:text-white"
            onClick={() => setShuffleEnabled(!shuffleEnabled)}
          >
            <Shuffle
              className="size-[17px]"
              color={shuffleEnabled ? "#22C55E" : "#fff"}
            />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 rounded-full text-white hover:bg-white/10"
            disabled={!isReady || !track}
            onClick={() => void previousInQueue().catch(console.error)}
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
            onClick={() => void nextInQueue().catch(console.error)}
            aria-label="Next track"
          >
            <SkipForward className="size-[18px] fill-current" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="size-7 rounded-sm hover:bg-white/10 hover:text-white"
            onClick={() => setLoopEnabled(!loopEnabled)}
          >
            <Repeat
              className="size-[17px]"
              color={loopEnabled ? "#22C55E" : "#fff"}
            />
          </Button>
        </div>
      </div>
    </div>
  );
}
