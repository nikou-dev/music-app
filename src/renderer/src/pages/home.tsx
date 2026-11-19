import { useRef, useState } from "react";
import { motion, stagger } from "motion/react";

import { Swiper, SwiperSlide } from "swiper/react";
import { FreeMode, Mousewheel, Navigation } from "swiper/modules";

import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import "swiper/css";
import { Button } from "@/components/ui/button";

interface HomeItem {
  id: string;
  name: string;
  image: string;
  type: "song" | "playlist" | "artist";
  subtitle: string;
}

interface PlaylistItem {
  id: string;
  name: string;
  image: string;
  description?: string;
  creator?: string;
}

interface HomePageProps {
  recents: HomeItem[];
  playlists: PlaylistItem[];
  onSelect?: (item: HomeItem | PlaylistItem) => void;
}

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      delayChildren: stagger(0.08, { startDelay: 0 }),
    },
  },
};

const cardVariants = {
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
};

const cardTransition = {
  duration: 0.3,
  ease: [0.22, 1, 0.36, 1] as const,
};

export function HomePage({ recents, playlists, onSelect }: HomePageProps) {
  const [showAllRecents, setShowAllRecents] = useState(false);

  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-y-auto px-4 pb-8 pt-6 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
      {/* Recents */}
      <section className="mb-8 shrink-0">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#e8dfe0]">Recents</h2>

          <button
            onClick={() => setShowAllRecents((current) => !current)}
            className="flex items-center gap-1 text-xs font-semibold text-white/50 transition-colors hover:text-white"
          >
            {showAllRecents ? "Show less" : "Show all"}

            {showAllRecents ? (
              <ChevronUp size={14} />
            ) : (
              <ChevronDown size={14} />
            )}
          </button>
        </div>

        {showAllRecents ? (
          <motion.div
            key="recents-grid"
            className="grid grid-cols-[repeat(auto-fill,minmax(145px,164px))] gap-2"
            initial="hidden"
            animate="visible"
            variants={containerVariants}
          >
            {recents.map((item) => (
              <motion.button
                key={item.id}
                variants={cardVariants}
                transition={cardTransition}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelect?.(item)}
                className="group min-w-0 rounded-xl border border-white/[0.07] bg-black/15 p-2 text-left transition-colors hover:bg-white/[0.06]"
              >
                <img
                  src={item.image || undefined}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="mb-2 aspect-square w-full rounded-xl bg-white/10 object-cover"
                />

                <p className="truncate text-xs font-semibold text-[#e8dfe0]">
                  {item.name}
                </p>

                <p className="mt-1 truncate text-[11px] text-white/55">
                  {item.subtitle}
                </p>
              </motion.button>
            ))}
          </motion.div>
        ) : (
          <div className="group/recents relative">
            <Swiper
              modules={[FreeMode, Mousewheel, Navigation]}
              freeMode
              mousewheel={{
                forceToAxis: true,
                sensitivity: 0.7,
              }}
              navigation={{
                prevEl: prevRef.current,
                nextEl: nextRef.current,
              }}
              onBeforeInit={(swiper) => {
                if (
                  typeof swiper.params.navigation !== "boolean" &&
                  swiper.params.navigation
                ) {
                  swiper.params.navigation.prevEl = prevRef.current;
                  swiper.params.navigation.nextEl = nextRef.current;
                }
              }}
              slidesPerView="auto"
              spaceBetween={8}
              className="!overflow-visible"
            >
              {recents.map((item, index) => (
                <SwiperSlide key={item.id} className="!w-[164px]">
                  <motion.button
                    initial="hidden"
                    animate="visible"
                    variants={cardVariants}
                    transition={{
                      ...cardTransition,
                      delay: index * 0.08,
                    }}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onSelect?.(item)}
                    className="group w-full rounded-xl border border-white/[0.07] bg-black/15 p-2 text-left transition-colors hover:bg-white/[0.06]"
                  >
                    <img
                      src={item.image || undefined}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="mb-2 aspect-square w-full rounded-xl bg-white/10 object-cover"
                    />

                    <p className="truncate text-xs font-semibold text-[#e8dfe0]">
                      {item.name}
                    </p>

                    <p className="mt-1 truncate text-[11px] text-white/55">
                      {item.subtitle}
                    </p>
                  </motion.button>
                </SwiperSlide>
              ))}
            </Swiper>

            <div className="pointer-events-none absolute inset-y-0 left-0 right-0 z-30 flex items-center justify-between">
              <Button
                ref={prevRef}
                variant="secondary"
                size="icon"
                className="pointer-events-auto h-10 w-10 rounded-full border border-white/10 bg-zinc-900/90 text-white shadow-xl backdrop-blur-md hover:bg-zinc-800"
                aria-label="Previous"
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>

              <Button
                ref={nextRef}
                variant="secondary"
                size="icon"
                className="pointer-events-auto h-10 w-10 rounded-full border border-white/10 bg-zinc-900/90 text-white shadow-xl backdrop-blur-md hover:bg-zinc-800"
                aria-label="Next"
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Your playlists */}
      <section>
        <h2 className="mb-3 text-base font-bold tracking-tight text-[#e8dfe0]">
          Your playlists
        </h2>

        {playlists.length > 0 ? (
          <motion.div
            className="grid grid-cols-[repeat(auto-fill,minmax(150px,180px))] gap-2"
            initial="hidden"
            animate="visible"
            variants={containerVariants}
          >
            {playlists.map((playlist) => (
              <motion.button
                key={playlist.id}
                variants={cardVariants}
                transition={cardTransition}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() =>
                  onSelect?.({
                    ...playlist,
                    type: "playlist",
                    subtitle: playlist.description || "Playlist",
                  })
                }
                className="group min-w-0 rounded-xl border border-white/[0.07] bg-black/15 p-2 text-left transition-colors hover:bg-white/[0.06]"
              >
                <img
                  src={playlist.image || undefined}
                  alt=""
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="mb-2 aspect-square w-full rounded-xl bg-white/10 object-cover"
                />

                <p className="truncate text-sm font-semibold text-[#e8dfe0]">
                  {playlist.name}
                </p>

                <p className="mt-1 line-clamp-2 min-h-8 text-xs text-white/60">
                  {playlist.description || `By ${playlist.creator || "You"}`}
                </p>
              </motion.button>
            ))}
          </motion.div>
        ) : (
          <p className="py-8 text-center text-sm text-white/40">
            You haven't created any playlists yet
          </p>
        )}
      </section>
    </div>
  );
}

export default HomePage;
