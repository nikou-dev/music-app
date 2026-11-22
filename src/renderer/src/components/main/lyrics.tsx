import React, {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Button } from "@/components/ui/button";
import { ExternalLink, RefreshCw, User } from "lucide-react";

import type { LyricsBody, LyricsLine } from "@/types/lyrics";

import { Animate } from "@/utils/spicy-lyrics/utils/Lyrics/Animator/Lyrics/LyricsAnimator";
import { TimeSetter } from "@/utils/spicy-lyrics/utils/Lyrics/Animator/Lyrics/LyricsSetter";
import { LyricsObject } from "@/utils/spicy-lyrics/utils/Lyrics/runtime";
import { $currentLyricsType } from "@/utils/spicy-lyrics/utils/stores";

import "@/utils/spicy-lyrics/css/Lyrics/Mixed.css";
import "@/assets/css/Lyrics.css";

interface LyricsProps {
  lyrics: LyricsBody;
  positionMs: number;
  isPlaying: boolean;
  onSeek: (positionMs: number) => void;
  source?: string;
  uploader?: {
    username?: string;
    avatar?: string;
    url?: string;
  } | null;
}

interface RenderedLine {
  source: LyricsLine;
  background: boolean;
  oppositeAligned: boolean;
}

interface LyricsRendererProps {
  lines: RenderedLine[];
  lineRefs: React.MutableRefObject<(HTMLDivElement | null)[]>;
  wordRefs: React.MutableRefObject<(HTMLSpanElement | null)[][]>;
  onSeek: (positionMs: number) => void;
  source?: string;
  uploader?: LyricsProps["uploader"];
}

// This component only rerenders when the actual lyrics change.
const LyricsRenderer = memo(function LyricsRenderer({
  lines,
  lineRefs,
  wordRefs,
  onSeek,
  source,
  uploader,
}: LyricsRendererProps) {
  useLayoutEffect(() => {
    const rendered = lines.map(({ source, background }, lineIndex) => {
      const element = lineRefs.current[lineIndex];

      if (!element) return null;

      const syllables = source.Syllables.map((syllable, wordIndex) => {
        const wordElement = wordRefs.current[lineIndex]?.[wordIndex];

        if (!wordElement) return null;

        return {
          HTMLElement: wordElement,
          StartTime: syllable.StartTime * 1000,
          EndTime: syllable.EndTime * 1000,
          TotalTime: (syllable.EndTime - syllable.StartTime) * 1000,
          ...(background ? { BGWord: true } : {}),
        };
      }).filter((word) => word !== null);

      return {
        HTMLElement: element,
        StartTime: source.StartTime * 1000,
        EndTime: source.EndTime * 1000,
        TotalTime: (source.EndTime - source.StartTime) * 1000,
        LeadEndTime: source.EndTime * 1000,
        ...(background ? { BGLine: true } : {}),
        Syllables: {
          Lead: syllables,
        },
      };
    });

    LyricsObject.Types.Syllable.Lines = rendered.filter(
      (line) => line !== null,
    );

    $currentLyricsType.set("Syllable");
  }, [lines, lineRefs, wordRefs]);

  return (
    <div
      className="SpicyLyricsScrollContainer data-lyrics-scroll"
      data-lyrics-type="Syllable"
      style={{
        paddingTop: "24px",
        paddingBottom: "35%",
      }}
    >
      {lines.map(({ source, background, oppositeAligned }, lineIndex) => (
        <div
          key={`${lineIndex}-${background ? "background" : "lead"}`}
          ref={(element) => {
            lineRefs.current[lineIndex] = element;
          }}
          onClick={() => onSeek(source.StartTime * 1000)}
          className={[
            "line relative isolate overflow-hidden rounded-xl",
            background ? "bg-line" : "",
            oppositeAligned ? "OppositeAligned" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          style={{ cursor: "pointer", marginBottom: "0.75rem" }}
        >
          {(() => {
            const groups: {
              key: number;
              syllables: typeof source.Syllables;
              grouped: boolean;
            }[] = [];

            let currentGroup: (typeof groups)[number] | null = null;

            source.Syllables.forEach((syllable, index) => {
              const previous = source.Syllables[index - 1];
              const partOfWord =
                syllable.IsPartOfWord || previous?.IsPartOfWord;

              if (partOfWord) {
                if (!currentGroup) {
                  currentGroup = {
                    key: index,
                    syllables: [],
                    grouped: true,
                  };

                  groups.push(currentGroup);
                }

                currentGroup.syllables.push(syllable);

                if (!syllable.IsPartOfWord) {
                  currentGroup = null;
                }
              } else {
                currentGroup = null;

                groups.push({
                  key: index,
                  syllables: [syllable],
                  grouped: false,
                });
              }
            });

            return groups.map((group) => {
              const words = group.syllables.map((syllable) => {
                const wordIndex = source.Syllables.indexOf(syllable);

                return (
                  <span
                    key={wordIndex}
                    ref={(element) => {
                      if (!wordRefs.current[lineIndex]) {
                        wordRefs.current[lineIndex] = [];
                      }

                      wordRefs.current[lineIndex][wordIndex] = element;
                    }}
                    className={[
                      "word",
                      background ? "bg-word" : "",
                      wordIndex === source.Syllables.length - 1
                        ? "LastWordInLine"
                        : syllable.IsPartOfWord
                          ? "PartOfWord"
                          : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    style={
                      {
                        "--gradient-position": "-20%",
                        "--text-shadow-opacity": "0%",
                        "--text-shadow-blur-radius": "4px",
                        scale: "0.95",
                        transform:
                          "translateY(calc(var(--DefaultLyricsSize) * 0.01))",
                      } as React.CSSProperties
                    }
                  >
                    {syllable.Text}
                  </span>
                );
              });

              return group.grouped ? (
                <span className="word-group" key={group.key}>
                  {words}
                </span>
              ) : (
                <React.Fragment key={group.key}>{words}</React.Fragment>
              );
            });
          })()}
        </div>
      ))}
      {(source || uploader?.username) && (
        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-5">
          {source && (
            <div className="flex flex-col gap-1">
              <span className="text-xs text-white/40">Lyrics provided by</span>
              <span className="text-sm font-medium text-white/70">
                {source}
              </span>
            </div>
          )}

          {uploader?.username && (
            <div className="flex flex-col gap-1">
              <span className="text-xs text-white/40">Uploaded by</span>

              {uploader.url ? (
                <a
                  href={uploader.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-fit items-center gap-2 text-sm font-medium text-white/70 transition-colors hover:text-white"
                >
                  {uploader.avatar ? (
                    <img
                      src={uploader.avatar}
                      alt=""
                      className="size-6 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex size-6 items-center justify-center rounded-full bg-white/10">
                      <User size={13} />
                    </span>
                  )}

                  {uploader.username}
                  <ExternalLink size={13} className="text-white/40" />
                </a>
              ) : (
                <span className="text-sm font-medium text-white/70">
                  {uploader.username}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
});

export function Lyrics({
  lyrics,
  positionMs,
  isPlaying,
  onSeek,
  source,
  uploader,
}: LyricsProps) {
  const [autoScroll, setAutoScroll] = useState(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const lineRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wordRefs = useRef<(HTMLSpanElement | null)[][]>([]);

  const playbackClockRef = useRef({
    position: positionMs,
    timestamp: performance.now(),
  });

  const renderedLines = useMemo<RenderedLine[]>(() => {
    if (lyrics?.Type !== "Syllable" || !lyrics.Content?.length) {
      return [];
    }

    return lyrics.Content.flatMap((content) => {
      if (!content?.Lead?.Syllables?.length) {
        return [];
      }

      const oppositeAligned = content.OppositeAligned ?? false;

      const result: RenderedLine[] = [
        {
          source: content.Lead,
          background: false,
          oppositeAligned,
        },
      ];

      for (const background of content.Background ?? []) {
        if (background?.Syllables?.length) {
          result.push({
            source: background,
            background: true,
            oppositeAligned,
          });
        }
      }

      return result;
    });
  }, [lyrics]);

  const activeLineIndex = renderedLines.findIndex(
    ({ source, background }) =>
      !background &&
      positionMs >= source.StartTime * 1000 &&
      positionMs <= source.EndTime * 1000,
  );

  // Reset the playback clock when Spotify reports a new position.
  useLayoutEffect(() => {
    playbackClockRef.current = {
      position: positionMs,
      timestamp: performance.now(),
    };

    TimeSetter(positionMs);

    if (!isPlaying) {
      Animate(positionMs);
    }
  }, [positionMs, isPlaying]);

  // Animate independently of React rendering.
  useEffect(() => {
    if (!isPlaying) return;

    let frameId = 0;

    const animateFrame = () => {
      const clock = playbackClockRef.current;

      const position = clock.position + (performance.now() - clock.timestamp);

      Animate(position);

      frameId = requestAnimationFrame(animateFrame);
    };

    frameId = requestAnimationFrame(animateFrame);

    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [isPlaying]);

  // Scroll only when the active line changes and is outside the viewport.
  // Keep the active lyric near the center of the viewport.
  useEffect(() => {
    if (!autoScroll || activeLineIndex < 0) return;

    const container = containerRef.current;
    const line = lineRefs.current[activeLineIndex];

    if (!container || !line) return;

    const containerRect = container.getBoundingClientRect();
    const lineRect = line.getBoundingClientRect();

    const containerCenter = containerRect.top + containerRect.height / 2;
    const lineCenter = lineRect.top + lineRect.height / 2;

    const offset = lineCenter - containerCenter;

    // Avoid unnecessary scrolling when already close to the center.
    if (Math.abs(offset) < 30) return;

    container.scrollTo({
      top: container.scrollTop + offset,
      behavior: "smooth",
    });
  }, [activeLineIndex, autoScroll]);

  const disableAutoScroll = () => {
    setAutoScroll(false);
  };

  const syncLyrics = () => {
    setAutoScroll(true);

    if (activeLineIndex < 0) return;

    const container = containerRef.current;
    const line = lineRefs.current[activeLineIndex];

    if (!container || !line) return;

    const containerRect = container.getBoundingClientRect();
    const lineRect = line.getBoundingClientRect();

    const containerCenter = containerRect.top + containerRect.height / 2;
    const lineCenter = lineRect.top + lineRect.height / 2;

    container.scrollTo({
      top: container.scrollTop + (lineCenter - containerCenter),
      behavior: "smooth",
    });
  };

  if (renderedLines.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        No lyrics available.
      </div>
    );
  }

  return (
    <div
      id="SpicyLyricsPage"
      className="SpicyRenderer flex h-full min-h-0 flex-col overflow-hidden"
      style={
        {
          "--DefaultLyricsSize": "clamp(1.85rem, 7cqw, 3.5rem)",
        } as React.CSSProperties
      }
    >
      <div className="LyricsContainer flex min-h-0 flex-1 flex-col overflow-hidden">
        <div
          ref={containerRef}
          className="LyricsContent relative h-full min-h-0 flex-1 overflow-y-auto overscroll-contain"
          onWheel={disableAutoScroll}
          onTouchStart={disableAutoScroll}
        >
          <LyricsRenderer
            lines={renderedLines}
            lineRefs={lineRefs}
            wordRefs={wordRefs}
            onSeek={(ms: number) => {
              onSeek(ms);
              syncLyrics();
            }}
            source={source}
            uploader={uploader}
          />
        </div>

        {!autoScroll && (
          <Button
            variant="secondary"
            className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-xl lyrics-sync-button"
            onClick={syncLyrics}
          >
            <RefreshCw size={14} />
            Sync
          </Button>
        )}
      </div>
    </div>
  );
}
