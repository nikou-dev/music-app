import { useEffect, useState } from "react";

import { motion } from "motion/react";

import { Button } from "@/components/ui/button";
import { Heart, Pause, Play } from "lucide-react";

import { usePlayback } from "@/contexts/playback-context";

interface SearchResultType {
  added: boolean;
  track: SpotifyTrack;
  onAdd?: (track: SpotifyTrack) => void;
}

export function SearchResult({ added, track, onAdd }: SearchResultType) {
  const { spotify, track: playingTrack } = usePlayback();

  const [playCooldown, setPlayCooldown] = useState(false);
  const [paused, setPaused] = useState(true);

  const handlePlay = async () => {
    if (playCooldown) return;

    if (playingTrack && playingTrack.id === track.id) {
      if (paused) {
        spotify.resume();
      } else {
        spotify.pause();
      }

      return;
    }

    setPlayCooldown(true);

    try {
      await spotify.playTrack(track.id);
    } catch (error) {
      console.error("Failed to play track:", error);
    } finally {
      setTimeout(() => {
        setPlayCooldown(false);
      }, 1000);
    }
  };

  useEffect(() => {
    setPaused(spotify.state?.paused ?? true);
  }, [spotify.state]);

  return (
    <motion.div
      whileHover={{
        backgroundColor: "rgba(255,255,255,0.07)",
      }}
      transition={{ duration: 0.15 }}
      className="group flex min-h-[64px] items-center gap-3 rounded-xl px-2 py-2"
    >
      <div className="relative">
        <img
          src={track.cover || undefined}
          alt=""
          className="size-12 shrink-0 rounded-sm bg-white/10 object-cover"
        />
        <Button
          variant="ghost"
          className="absolute left-0 top-0 cursor-pointer w-full h-full transition-opacity duration-300 opacity-0 hover:opacity-100 bg-transparent hover:bg-transparent"
          onClick={async () => {
            await handlePlay();
          }}
        >
          {playingTrack?.id === track.id && !paused ? (
            <Pause fill="#fff" stroke="#fff" />
          ) : (
            <Play fill="#fff" stroke="#fff" />
          )}
        </Button>
      </div>

      <div className="min-w-0 flex-1">
        <p
          className="cursor-pointer truncate text-sm font-medium text-white hover:underline"
          onClick={() => {
            console.log("open album page", track.album);
          }}
        >
          {track.title}
        </p>

        <p
          className="cursor-pointer truncate text-sm text-white/60 hover:underline"
          onClick={() => {
            console.log("open artist page", track.artist);
          }}
        >
          Song · {track.artist}
        </p>
      </div>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => onAdd?.(track)}
        title={added ? "Remove from library" : "Add to library"}
        className={`!size-8 shrink-0 rounded-full p-0 transition-all ${
          added
            ? "text-white hover:bg-white/10 hover:text-white"
            : "text-white/50 hover:scale-110 hover:bg-white/10 hover:text-white"
        }`}
      >
        <Heart
          className="size-[18px] transition-all"
          strokeWidth={1.8}
          fill={added ? "currentColor" : "none"}
        />
      </Button>
    </motion.div>
  );
}
