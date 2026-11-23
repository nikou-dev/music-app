import { AnimatePresence, motion, stagger } from "motion/react";

import { SearchResult } from "./searchResult";

interface SearchResultsProps {
  results: SpotifySearchResults;
  onAdd?: (track: SpotifyTrack) => void;
  addedTrackIds?: string[];
}

export function SearchResults({
  results,
  onAdd,
  addedTrackIds = [],
}: SearchResultsProps) {
  const items: SpotifySearchItem[] = [
    ...(results?.tracks ?? []).map((data) => ({
      type: "track" as const,
      data,
    })),
    ...(results?.artists ?? []).map((data) => ({
      type: "artist" as const,
      data,
    })),
    ...(results?.albums ?? []).map((data) => ({
      type: "album" as const,
      data,
    })),
    ...(results?.playlists ?? []).map((data) => ({
      type: "playlist" as const,
      data,
    })),
  ];

  return (
    <AnimatePresence>
      {items.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{
            duration: 0.3,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="absolute left-0 top-[calc(100%+1rem)] z-50 w-full overflow-hidden rounded-xl border border-white/[0.08] bg-black/15 shadow-[0_12px_40px_rgba(0,0,0,0.4)] backdrop-blur-sm [app-region:no-drag]"
        >
          <div className="max-h-[390px] overflow-y-auto p-2 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
            <motion.div
              className="flex flex-col"
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: {
                  transition: {
                    delayChildren: stagger(0.1, {
                      startDelay: 0,
                    }),
                  },
                },
              }}
            >
              <AnimatePresence mode="popLayout">
                {items.map((item) => (
                  <motion.div
                    key={`${item.type}-${item.data.id}`}
                    layout
                    variants={{
                      hidden: {
                        opacity: 0,
                        y: -25,
                        scale: 0.98,
                        filter: "blur(6px)",
                      },
                      visible: {
                        opacity: 1,
                        y: 0,
                        scale: 1,
                        filter: "blur(0px)",
                      },
                    }}
                    exit={{
                      opacity: 0,
                      y: -8,
                      scale: 0.97,
                      filter: "blur(4px)",
                    }}
                    transition={{
                      duration: 0.65,
                      ease: [0.22, 1, 0.36, 1],
                      layout: { duration: 0.3 },
                    }}
                  >
                    <SearchResult
                      item={item}
                      added={
                        item.type === "track" &&
                        addedTrackIds.includes(item.data.id)
                      }
                      onAdd={onAdd}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
