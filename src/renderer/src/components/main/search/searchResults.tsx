import { AnimatePresence, motion, stagger } from "motion/react";
import { SearchResult } from "./searchResult";

import backdropBlurUrl from "@/assets/backdrop-blur.svg?url";

interface SearchResultsProps {
  results: SpotifyTrack[];
  onAdd?: (track: SpotifyTrack) => void;
  addedTrackIds?: string[];
}

export function SearchResults({
  results,
  onAdd,
  addedTrackIds = [],
}: SearchResultsProps) {
  return (
    <AnimatePresence>
      {results.length > 0 && (
        <motion.div
          initial={{
            opacity: 0,
            y: -10,
            scale: 0.98,
            filter: "blur(6px)",
          }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            filter: "blur(0px)",
          }}
          exit={{
            opacity: 0,
            y: -8,
            scale: 0.98,
            filter: "blur(4px)",
          }}
          transition={{
            duration: 0.1,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="absolute left-0 top-[calc(100%+1rem)] z-50 w-full overflow-hidden rounded-xl border border-white/[0.08] bg-black/80 shadow-[0_12px_40px_rgba(0,0,0,0.4)] [app-region:no-drag]"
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
                {results.map((track) => (
                  <motion.div
                    key={track.id}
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
                      layout: {
                        duration: 0.3,
                      },
                    }}
                  >
                    <SearchResult
                      track={track}
                      added={addedTrackIds.includes(track.id)}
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
