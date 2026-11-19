import { cn } from "@/lib/utils";

import type { Track } from "@/contexts/playbackContext";

interface PlaylistCoverProps {
  tracks: Pick<Track, "id" | "cover">[];
  className?: string;
  size?: number;
}

export function PlaylistCover({
  tracks,
  className,
  size = 150,
}: PlaylistCoverProps) {
  const coverTracks = tracks.slice(0, 4);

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
