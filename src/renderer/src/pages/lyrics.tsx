import { usePlayback } from "@/contexts/playbackContext";

import { Lyrics } from "@/components/main/lyrics";
import { ExternalLink, User } from "lucide-react";

export function LyricsPage() {
  const { lyrics, lyrics_uploader, lyricsLoading, lyricsError, spotify } =
    usePlayback();

  return (
    <main className="flex h-full min-h-0 flex-col overflow-hidden text-white">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-8 py-6">
        {lyricsLoading ? (
          <p className="py-8 text-center text-sm text-white/50">
            Loading lyrics...
          </p>
        ) : lyricsError ? (
          <p className="py-8 text-center text-sm text-white/50">
            {lyricsError}
          </p>
        ) : !lyrics?.Content?.length ? (
          <div className="flex flex-1 items-center justify-center">
            <p className="text-sm text-white/50">No lyrics available.</p>
          </div>
        ) : (
          <>
            <div className="min-h-0 flex-1">
              <Lyrics
                lyrics={lyrics}
                positionMs={spotify.state?.position ?? 0}
                isPlaying={spotify.state?.paused === false}
                onSeek={spotify.seek}
                source={lyrics_uploader?.source ?? "Unknown source"}
                uploader={
                  lyrics_uploader?.source === "spicy_lyrics"
                    ? lyrics_uploader.UploadAttribution.Uploader
                    : null
                }
              />
            </div>
          </>
        )}
      </div>
    </main>
  );
}
