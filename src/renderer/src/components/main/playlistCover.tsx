import { cn } from "@/lib/utils";

import type { Track } from "@/contexts/playbackContext";
import { Music2 } from "lucide-react";
import { useContent } from "@/contexts/contentProvider";

interface PlaylistCoverProps {
  playlistId: string;
  tracks: Pick<Track, "id" | "cover">[];
  className?: string;
  size?: number;
  noIcon?: boolean;
}

export function PlaylistCover({
  playlistId,
  tracks,
  className,
  size = 150,
  noIcon,
}: PlaylistCoverProps) {
  const { playlists } = useContent();

  const playlist = playlists.find((p) => p.id === playlistId);

  const coverTracks = tracks.slice(0, 4);

  if (playlist?.icon && !noIcon) {
    return (
      <div
        className={cn(
          "flex aspect-square shrink-0 items-center justify-center bg-black/15 rounded-xl border border-white/20",
          className,
        )}
        style={{ width: size, height: size }}
      >
        <img className="w-full h-full aspect-square" src={playlist.icon} />
      </div>
    );
  }

  if (!tracks || tracks.length === 0) {
    return (
      <div
        className={cn(
          "flex aspect-square shrink-0 items-center justify-center bg-black/15 rounded-xl border border-white/20",
          className,
        )}
        style={{ width: size, height: size }}
      >
        <Music2 className="size-[60%] fill-white text-white" />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-xl shadow-2xl",
        className,
      )}
      style={{ width: size, height: size }}
    >
      {coverTracks.map((track, index) => (
        <img
          key={track.id}
          src={track.cover}
          alt="Album cover"
          className={`size-full object-cover ${
            coverTracks.length === 1
              ? "col-span-2 row-span-2"
              : coverTracks.length === 2
                ? "row-span-2"
                : coverTracks.length === 3 && index === 2
                  ? "col-span-2"
                  : ""
          }`}
        />
      ))}
    </div>
  );
}
