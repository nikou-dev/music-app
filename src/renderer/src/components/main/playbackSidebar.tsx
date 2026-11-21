import { cn } from "@/lib/utils";
import { usePlayback } from "@/contexts/playbackContext";

import { Lyrics } from "./lyrics";

export function PlaybackSidebar() {
  const { lyrics, lyricsLoading, lyricsError, spotify } = usePlayback();

  if (lyricsLoading) {
    return <p>Loading lyrics...</p>;
  }

  if (lyricsError) {
    return <p>{lyricsError}</p>;
  }

  if (!lyrics) {
    return <p>No lyrics available.</p>;
  }

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col overflow-hidden",
        "border-l border-white/[0.1]",
        "bg-black/15",
        "text-[#e8dfe0]",
        "transition-[width,min-width,max-width,padding]",
        "w-[320px] min-w-[260px] max-w-[380px] p-4",
      )}
    >
      <Lyrics
        lyrics={lyrics}
        positionMs={spotify.state?.position ?? 0}
        isPlaying={spotify.state?.paused === false}
        onSeek={spotify.seek}
      />
    </aside>
  );
}
