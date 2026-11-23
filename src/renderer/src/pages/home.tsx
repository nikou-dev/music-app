import { useRef, useState } from "react";
import { motion, stagger } from "motion/react";

import { Swiper, SwiperSlide } from "swiper/react";
import { FreeMode, Mousewheel, Navigation } from "swiper/modules";

import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Play,
} from "lucide-react";

import "swiper/css";
import { Button } from "@/components/ui/button";

import { useContent, type RecentItem } from "@/contexts/contentProvider";
import { usePlayback } from "@/contexts/playbackContext";
import { cn } from "@/lib/utils";

import { PlaylistCover } from "@/components/main/playlistCover";
import LikedSongsCover from "@/components/main/likedSongsCover";

interface HomePageProps {
  recents: RecentItem[];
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

export default function HomePage({ recents }: HomePageProps) {
  const {
    setCurrentPage,
    setOpenAlbumId,
    setOpenPlaylistId,
    setOpenArtistId,
    addRecentlyPlayed,
    playlists,
  } = useContent();
  const { track: playingTrack, spotify, setPlayingPlaylistId } = usePlayback();

  const [playCooldown, setPlayCooldown] = useState(false);

  const [showAllRecents, setShowAllRecents] = useState(false);
  const [showAllPlaylists, setShowAllPlaylists] = useState(false);

  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const renderRecentCover = (item: RecentItem) => {
    if (item.type === "playlist") {
      if (item.id === "liked-songs") {
        return (
          <LikedSongsCover className="mb-2 aspect-square w-full rounded-xl max-h-[150px]" />
        );
      }

      const playlist = playlists.find((playlist) => playlist.id === item.id);

      return (
        <PlaylistCover
          playlistId={item.id}
          tracks={playlist?.tracks ?? []}
          className="mb-2 aspect-square w-full rounded-xl"
          size={150}
        />
      );
    }

    return (
      <img
        src={item.image || undefined}
        alt=""
        loading="lazy"
        referrerPolicy="no-referrer"
        className="mb-2 aspect-square w-full rounded-xl bg-white/10 object-cover"
      />
    );
  };

  const handlePlay = async (item: RecentItem) => {
    if (!item.id || playCooldown || !spotify.isReady) return;

    const paused = spotify.state?.paused ?? true;
    const isCurrentTrack = playingTrack !== null && playingTrack.id === item.id;

    if (isCurrentTrack) {
      try {
        if (paused) {
          await spotify.resume();
          addRecentlyPlayed(item);
        } else {
          await spotify.pause();
        }
      } catch (error) {
        console.error("Failed to toggle playback:", error);
      }

      return;
    }

    setPlayCooldown(true);

    try {
      setPlayingPlaylistId(null);
      await spotify.playTrack(item.id);
      addRecentlyPlayed(item);
    } catch (error) {
      console.error("Failed to play track:", error);
    } finally {
      setTimeout(() => {
        setPlayCooldown(false);
      }, 1000);
    }
  };

  const selectRecent = (item: RecentItem) => {
    switch (item.type) {
      case "playlist":
        setOpenPlaylistId(item.id);
        setCurrentPage("playlist");
        break;
      case "album":
        setOpenAlbumId(item.id);
        setCurrentPage("album");
        break;
      case "artist":
        setOpenArtistId(item.id);
        setCurrentPage("artist");
        break;
      case "song":
        // Handle song playback separately through your playback context.
        break;
    }
  };

  const selectPlaylist = (playlistId: string) => {
    setOpenPlaylistId(playlistId);
    setCurrentPage("playlist");
  };

  const renderPlaylistCover = (playlistId: string) => {
    if (playlistId === "liked-songs") {
      return (
        <LikedSongsCover className="mb-2 aspect-square w-full rounded-xl" />
      );
    }

    const playlist = playlists.find((item) => item.id === playlistId);

    return (
      <PlaylistCover
        playlistId={playlistId}
        tracks={playlist?.tracks ?? []}
        className="mb-2 aspect-square w-full rounded-xl"
      />
    );
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-y-auto px-4 pb-8 pt-6 scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
      {/* Recents */}
      <section
        className={cn(
          "mb-8 shrink-0",
          !recents || recents.length === 0 ? "hidden" : "",
        )}
      >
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
              <motion.div
                key={item.id}
                variants={cardVariants}
                transition={cardTransition}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => selectRecent(item)}
                className="group relative min-w-0 cursor-pointer rounded-xl border border-white/[0.07] bg-black/15 p-2 text-left transition-colors hover:bg-white/[0.06]"
              >
                {renderRecentCover(item)}

                {item.type === "song" && (
                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      handlePlay(item);
                    }}
                    disabled={playCooldown || !spotify.isReady}
                    className="absolute right-4 top-4 flex h-10 w-10 translate-y-1 items-center justify-center rounded-full bg-[#e8dfe0] text-black opacity-0 shadow-lg transition-all duration-200 hover:scale-105 hover:bg-white group-hover:translate-y-0 group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label={`Play ${item.title}`}
                  >
                    <Play size={18} fill="currentColor" />
                  </button>
                )}

                <p className="truncate text-xs font-semibold text-[#e8dfe0]">
                  {item.title}
                </p>

                <p className="mt-1 truncate text-[11px] text-white/55 capitalize">
                  {item.type}
                </p>
              </motion.div>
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
              {recents.map((item) => (
                <SwiperSlide key={item.id} className="!w-[164px]">
                  <motion.div
                    key={item.id}
                    variants={cardVariants}
                    transition={cardTransition}
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => selectRecent(item)}
                    className="group relative min-w-0 cursor-pointer rounded-xl border border-white/[0.07] bg-black/15 p-2 text-left transition-colors hover:bg-white/[0.06]"
                  >
                    {renderRecentCover(item)}

                    {item.type === "song" && (
                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          handlePlay(item);
                        }}
                        disabled={playCooldown || !spotify.isReady}
                        className="absolute right-4 top-4 flex h-10 w-10 translate-y-1 items-center justify-center rounded-full bg-[#e8dfe0] text-black opacity-0 shadow-lg transition-all duration-200 hover:scale-105 hover:bg-white group-hover:translate-y-0 group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
                        aria-label={`Play ${item.title}`}
                      >
                        <Play size={18} fill="currentColor" />
                      </button>
                    )}

                    <p className="truncate text-xs font-semibold text-[#e8dfe0]">
                      {item.title}
                    </p>

                    <p className="mt-1 truncate text-[11px] text-white/55 capitalize">
                      {item.type}
                    </p>
                  </motion.div>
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
      <section className="mb-8 shrink-0">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#e8dfe0]">Your playlists</h2>

          {playlists.length > 0 && (
            <button
              onClick={() => setShowAllPlaylists((current) => !current)}
              className="flex items-center gap-1 text-xs font-semibold text-white/50 transition-colors hover:text-white"
            >
              {showAllPlaylists ? "Show less" : "Show all"}

              {showAllPlaylists ? (
                <ChevronUp size={14} />
              ) : (
                <ChevronDown size={14} />
              )}
            </button>
          )}
        </div>

        {playlists.length > 0 ? (
          showAllPlaylists ? (
            <motion.div
              key="playlists-grid"
              className="grid grid-cols-[repeat(auto-fill,minmax(145px,164px))] gap-2"
              initial="hidden"
              animate="visible"
              variants={containerVariants}
            >
              {playlists.map((playlist) => (
                <motion.div
                  key={playlist.id}
                  variants={cardVariants}
                  transition={cardTransition}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => selectPlaylist(playlist.id)}
                  className="group min-w-0 cursor-pointer rounded-xl border border-white/[0.07] bg-black/15 p-2 text-left transition-colors hover:bg-white/[0.06]"
                >
                  {renderPlaylistCover(playlist.id)}

                  <p className="truncate text-xs font-semibold text-[#e8dfe0]">
                    {playlist.name}
                  </p>

                  <p className="mt-1 truncate min-h-8 text-[11px] text-white/55">
                    {playlist.description || `By You`}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <div className="group/playlists relative">
              <Swiper
                modules={[FreeMode, Mousewheel, Navigation]}
                freeMode
                mousewheel={{
                  forceToAxis: true,
                  sensitivity: 0.7,
                }}
                slidesPerView="auto"
                spaceBetween={8}
                className="!overflow-visible"
              >
                {playlists.map((playlist) => (
                  <SwiperSlide key={playlist.id} className="!w-[164px]">
                    <motion.div
                      variants={cardVariants}
                      transition={cardTransition}
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => selectPlaylist(playlist.id)}
                      className="group min-w-0 cursor-pointer rounded-xl border border-white/[0.07] bg-black/15 p-2 text-left transition-colors hover:bg-white/[0.06]"
                    >
                      {renderPlaylistCover(playlist.id)}

                      <p className="truncate text-xs font-semibold text-[#e8dfe0]">
                        {playlist.name}
                      </p>

                      <p className="mt-1 line-clamp-2 min-h-8 text-[11px] text-white/55">
                        {playlist.description ||
                          `By ${playlist.creator || "You"}`}
                      </p>
                    </motion.div>
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>
          )
        ) : (
          <p className="py-8 text-center text-sm text-white/40">
            You haven't created any playlists yet
          </p>
        )}
      </section>
    </div>
  );
}
