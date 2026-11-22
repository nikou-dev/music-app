import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

import {
  ChevronDown,
  ChevronsUpDown,
  ExternalLink,
  Info,
  User,
} from "lucide-react";

import { usePlayback } from "@/contexts/playbackContext";

import { Lyrics } from "./lyrics";

import type { PageType } from "@/App";
import { useContent } from "@/contexts/contentProvider";

interface PlaybackSidebarType {
  setCurrentPage: (x: PageType) => void;
}

export function PlaybackSidebar({ setCurrentPage }: PlaybackSidebarType) {
  const {
    lyrics,
    lyrics_uploader,
    lyricsLoading,
    lyricsError,
    spotify,
    track,
  } = usePlayback();
  const { setOpenAlbumId, setOpenArtistId } = useContent();

  const [isOpen, setIsOpen] = useState(
    () => localStorage.getItem("lyricsIsOpen") !== "false",
  );

  const [expandedLyrics, setExpandedLyrics] = useState(
    () => localStorage.getItem("expandedLyrics") === "true",
  );

  const [lyricsSyncKey, setLyricsSyncKey] = useState(0);

  useEffect(() => {
    localStorage.setItem("lyricsIsOpen", String(isOpen));
  }, [isOpen]);

  useEffect(() => {
    localStorage.setItem("expandedLyrics", String(expandedLyrics));
  }, [expandedLyrics]);

  useEffect(() => {
    if (!expandedLyrics) return;
    updateSync();
  }, [expandedLyrics]);

  useEffect(() => {
    if (!isOpen) {
      setExpandedLyrics(false);
    }
  }, [isOpen]);

  useEffect(() => {
    updateSync();
  }, [track?.id]);

  const toggleExpanded = () => {
    setExpandedLyrics((current) => !current);
    setIsOpen(true);
  };

  const updateSync = () => {
    setLyricsSyncKey((key) => key + 1);
  };

  const openArtistPage = () => {
    if (!track?.artist) return;
    setOpenArtistId(track?.artist);
    setCurrentPage("artist");
  };

  return (
    <aside
      className={cn(
        "relative flex h-full shrink-0 flex-col overflow-hidden",
        "border-l border-white/[0.1]",
        "bg-black/15",
        "text-[#e8dfe0]",
        "w-[320px] min-w-[260px] max-w-[380px] p-4",
      )}
    >
      {/* Track */}
      {track?.id && (
        <div className="mt-10 mb-5 flex shrink-0 flex-col">
          <img className="w-full max-w-20 rounded-xl" src={track.cover} />
          <h1
            className="cursor-pointer text-white text-xl font-bold mt-3 hover:underline"
            onClick={() => {
              if (track.albumId) {
                setOpenAlbumId(track.albumId);
                setCurrentPage("album");
              } else {
                openArtistPage();
              }
            }}
          >
            {track.title}
          </h1>
          <h2
            className="cursor-pointer hover:underline"
            onClick={() => openArtistPage()}
          >
            {track.artist}
          </h2>
        </div>
      )}

      <div
        className={cn(
          "flex min-h-0 flex-col overflow-hidden",
          "border border-white/[0.08] bg-black/15",
          "backdrop-blur-xl shadow-lg shadow-black/10",
          "transition-all duration-300 ease-in-out",
          expandedLyrics
            ? "absolute inset-0 z-50 h-full w-full rounded-none"
            : cn(
                "relative rounded-2xl",
                isOpen ? "flex-1" : "h-[62px] shrink-0",
              ),
        )}
      >
        {/* Header */}
        <div className="flex h-14 shrink-0 items-center justify-between px-4">
          <h2 className="text-base font-semibold tracking-tight text-white">
            Lyrics
          </h2>

          <div className="flex items-center gap-1.5">
            <Dialog>
              <DialogTrigger className="flex items-center justify-center size-9 rounded-full border border-white/20 bg-white/[0.06] text-white/90 hover:bg-white/15 hover:text-white">
                <Info size={16} />
              </DialogTrigger>

              <DialogContent
                className="bg-black/20 backdrop-blur-xl"
                style={{ borderRadius: "1rem" }}
              >
                <DialogHeader>
                  <DialogTitle>Lyrics Provided By</DialogTitle>
                  <DialogDescription>
                    {lyrics_uploader?.source ?? "Unknown source"}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  {lyrics_uploader?.source === "spicy_lyrics" && (
                    <>
                      {(
                        [
                          {
                            label: "Uploaded by",
                            user: lyrics_uploader.UploadAttribution.Uploader,
                          },
                          {
                            label: "Lyrics by",
                            user: lyrics_uploader.UploadAttribution.Maker,
                          },
                        ] as const
                      ).map(({ label, user }) => (
                        <div
                          key={label}
                          className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3"
                        >
                          <div className="size-12 shrink-0 overflow-hidden rounded-full border border-white/10 bg-white/5">
                            {user.avatar ? (
                              <img
                                src={user.avatar}
                                alt={user.username}
                                className="size-full object-cover"
                              />
                            ) : (
                              <div className="flex size-full items-center justify-center text-white/40">
                                <User size={20} />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <p className="text-xs text-muted-foreground">
                              {label}
                            </p>
                            <p className="truncate font-medium text-white">
                              {user.username}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              ID: {user.id}
                            </p>
                          </div>

                          {user.url && (
                            <a
                              href={user.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`View ${user.username}'s profile`}
                              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/[0.06] text-white/70 transition-colors hover:bg-white/15 hover:text-white"
                            >
                              <ExternalLink size={15} />
                            </a>
                          )}
                        </div>
                      ))}
                    </>
                  )}

                  {!lyrics_uploader && (
                    <p className="text-sm text-muted-foreground">
                      No contributor information available.
                    </p>
                  )}
                </div>
              </DialogContent>
            </Dialog>

            <Button
              variant="ghost"
              size="icon"
              className="size-9 rounded-full border border-white/20 bg-white/[0.06] text-white/90 hover:bg-white/15 hover:text-white"
              onClick={toggleExpanded}
              title={expandedLyrics ? "Exit Expanded" : "Expand Lyrics"}
            >
              <ChevronsUpDown
                size={16}
                className={cn(
                  "transition-transform duration-300",
                  expandedLyrics && "rotate-180",
                )}
              />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="size-9 rounded-full border border-white/20 bg-white/[0.06] text-white/90 hover:bg-white/15 hover:text-white"
              onClick={() => setIsOpen((current) => !current)}
              title={isOpen ? "Close lyrics" : "Open lyrics"}
            >
              <ChevronDown
                size={17}
                className={cn(
                  "transition-transform duration-300",
                  isOpen && "rotate-180",
                )}
              />
            </Button>
          </div>
        </div>

        {/* Lyrics */}
        <div
          className={cn(
            "grid min-h-0 flex-1 transition-[grid-template-rows,opacity] duration-300 ease-in-out",
            isOpen
              ? "grid-rows-[minmax(0,1fr)] opacity-100"
              : "grid-rows-[0fr] opacity-0",
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="flex h-full min-h-0 flex-col border-t border-white/10 p-4">
              {lyricsLoading ? (
                <p className="py-8 text-center text-sm text-white/50">
                  Loading lyrics...
                </p>
              ) : lyricsError ? (
                <p className="py-8 text-center text-sm text-white/50">
                  {lyricsError}
                </p>
              ) : !lyrics?.Content?.length ? (
                <p className="py-8 text-center text-sm text-white/50">
                  No lyrics available.
                </p>
              ) : (
                <Lyrics
                  key={lyricsSyncKey}
                  lyrics={lyrics}
                  positionMs={spotify.state?.position ?? 0}
                  isPlaying={spotify.state?.paused === false}
                  onSeek={spotify.seek}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
