import { useEffect, useState } from "react";

import { ChevronDown, ChevronsUpDown, PanelRightClose } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

import { usePlayback } from "@/contexts/playbackContext";

import { Lyrics } from "./lyrics";

import type { PageType } from "@/App";

interface PlaybackSidebarType {
  setCurrentPage: (x: PageType) => void;
}

export function PlaybackSidebar({ setCurrentPage }: PlaybackSidebarType) {
  const { lyrics, lyricsLoading, lyricsError, spotify, track } = usePlayback();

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

  const toggleExpanded = () => {
    setExpandedLyrics((current) => !current);
    setIsOpen(true);
  };

  const updateSync = () => {
    setLyricsSyncKey((key) => key + 1);
  };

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
      <div
        className={cn(
          "flex shrink-0 flex-col overflow-hidden",
          "border border-white/[0.08] bg-black/15",
          "backdrop-blur-xl shadow-lg shadow-black/10",
          "transition-all duration-300 ease-in-out",
          expandedLyrics
            ? "absolute inset-0 z-50 h-full w-full rounded-none"
            : cn("relative rounded-2xl", isOpen ? "h-[320px]" : "h-[62px]"),
        )}
      >
        {/* Header */}
        <div className="flex h-[62px] shrink-0 items-center justify-between px-4">
          <h2 className="text-base font-semibold tracking-tight text-white">
            Lyrics
          </h2>

          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon"
              className="size-9 rounded-full border border-white/20 bg-white/[0.06] text-white/90 hover:bg-white/15 hover:text-white"
              onClick={() => {
                setCurrentPage("lyrics");
              }}
              title="Collapse lyrics"
            >
              <PanelRightClose size={16} />
            </Button>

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
