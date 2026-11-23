import { useEffect, useMemo, useRef, useState } from "react";

import { motion } from "framer-motion";
import { FreeMode, Mousewheel, Navigation } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

import "swiper/css";
import "swiper/css/free-mode";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";

import {
  Play,
  Pause,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Disc3,
} from "lucide-react";

import { useContent } from "@/contexts/contentProvider";
import { usePlayback, type LikedTrack } from "@/contexts/playbackContext";

type Track = Pick<
  LikedTrack,
  "id" | "title" | "artist" | "album" | "albumId" | "cover" | "duration"
>;

interface SpotifyArtist {
  id: string;
  name: string;
  image: string;
  followers: number;
  genres: string[];
  spotifyUri: string;
  spotifyUrl: string;
}

interface SpotifyArtistAlbum {
  id: string;
  name: string;
  type: string;
  releaseDate: string;
  totalTracks: number;
  cover: string;
  artist: string;
  artistId: string;
}

type AlbumCard = {
  id: string;
  name: string;
  image: string;
  subtitle: string;
};

function formatDuration(ms: number) {
  const seconds = Math.round(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatReleaseDate(date: string) {
  if (!date) return "";

  const year = date.slice(0, 4);

  if (date.length === 4) return year;

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return year;

  return parsedDate.toLocaleDateString("en-US", {
    year: "numeric",
  });
}

export function ArtistPage() {
  const playbackLock = useRef(false);
  const prevRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const { spotify, playingPlaylistId, playQueue } = usePlayback();

  const { openArtistId, setOpenAlbumId, setCurrentPage } = useContent();

  const [artist, setArtist] = useState<SpotifyArtist | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [albums, setAlbums] = useState<SpotifyArtistAlbum[]>([]);

  const [loading, setLoading] = useState(true);
  const [showAllAlbums, setShowAllAlbums] = useState(false);

  useEffect(() => {
    console.log(openArtistId);

    if (!openArtistId) {
      setCurrentPage("home");
      return;
    }

    let cancelled = false;

    const loadArtist = async () => {
      setLoading(true);
      setArtist(null);
      setTracks([]);
      setAlbums([]);
      setShowAllAlbums(false);

      try {
        const [artistResult, trackResults, albumResults] = await Promise.all([
          window.electronAPI.spotify.getArtist(openArtistId),
          window.electronAPI.spotify.getArtistTracks(openArtistId, ""),
          window.electronAPI.spotify.getArtistAlbums(openArtistId),
        ]);
        console.log(trackResults);

        if (cancelled) return;

        setArtist(artistResult);
        setTracks(trackResults);
        setAlbums(albumResults);
      } catch (error) {
        console.error("Failed to load Spotify artist:", error);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadArtist();

    return () => {
      cancelled = true;
    };
  }, [openArtistId, setCurrentPage]);

  const currentTrackId = spotify.state?.track_window.current_track.id ?? null;

  const isCurrentArtist = playingPlaylistId === openArtistId;
  const isPlaying = isCurrentArtist && !spotify.state?.paused;

  const togglePlay = async (shuffle = false, trackId?: string) => {
    if (playbackLock.current || !openArtistId || !tracks.length) return;

    playbackLock.current = true;

    try {
      if (!shuffle && !trackId && isCurrentArtist && currentTrackId) {
        if (spotify.state?.paused) {
          await spotify.resume();
        } else {
          await spotify.pause();
        }

        return;
      }

      if (trackId && isCurrentArtist && currentTrackId === trackId) {
        if (spotify.state?.paused) {
          await spotify.resume();
        } else {
          await spotify.pause();
        }

        return;
      }

      let startIndex = 0;

      if (trackId) {
        startIndex = tracks.findIndex((track) => track.id === trackId);
      } else if (shuffle) {
        startIndex = Math.floor(Math.random() * tracks.length);
      }

      if (startIndex < 0) return;

      await playQueue(tracks, startIndex, openArtistId);
    } catch (error) {
      console.error("Artist playback error:", error);
    } finally {
      playbackLock.current = false;
    }
  };

  const albumCards = useMemo<AlbumCard[]>(
    () =>
      albums.map((album) => ({
        id: album.id,
        name: album.name,
        image: album.cover,
        subtitle: [
          formatReleaseDate(album.releaseDate),
          album.type.charAt(0).toUpperCase() + album.type.slice(1),
        ]
          .filter(Boolean)
          .join(" · "),
      })),
    [albums],
  );

  const openAlbum = (albumId: string) => {
    setOpenAlbumId(albumId);
    setCurrentPage("album");
  };

  if (loading) {
    return (
      <div className="flex min-h-full items-center justify-center text-sm text-white/50">
        Loading artist...
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-2 text-center">
        <p className="text-sm font-medium text-white/75">Artist unavailable</p>

        <Button
          variant="ghost"
          className="hover:bg-white/10 rounded-xl"
          size="sm"
          onClick={() => setCurrentPage("home")}
        >
          Go back
        </Button>
      </div>
    );
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-y-auto text-white scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
      {/* Artist header */}
      <section className="relative flex min-h-[300px] shrink-0 items-end overflow-hidden">
        {artist.image && (
          <img
            src={artist.image}
            alt=""
            className="absolute inset-0 size-full object-cover object-center"
          />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#121212] via-black/45 to-black/10" />

        <div className="relative z-10 flex min-h-[300px] w-full flex-col justify-end px-6 pb-7 pt-12">
          <span className="mb-2 text-xs font-semibold text-white/80">
            Artist
          </span>

          <h1 className="max-w-full truncate text-5xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl">
            {artist.name}
          </h1>

          <p className="mt-3 text-sm font-medium text-white/80">
            {formatNumber(artist.followers)} followers
          </p>
        </div>
      </section>

      {/* Artist actions */}
      <div className="flex shrink-0 items-center gap-4 px-6 py-5">
        <Button
          size="icon"
          className="size-12 rounded-full bg-[#00e5a0] text-black hover:bg-[#00f0aa]"
          onClick={() => void togglePlay()}
          aria-label={isPlaying ? "Pause artist" : "Play artist"}
        >
          {isPlaying ? (
            <Pause className="size-5 fill-current" />
          ) : (
            <Play className="size-5 fill-current" />
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="size-10 rounded-full text-white/60 hover:bg-white/10 hover:text-white"
          onClick={() => void togglePlay(true)}
          aria-label="Shuffle artist"
          title="Shuffle"
        >
          <Shuffle className="size-6" />
        </Button>
      </div>

      {/* Popular tracks */}
      <section className="shrink-0 px-6 pb-8">
        <h2 className="mb-4 text-xl font-bold tracking-tight">Popular</h2>

        <div className="grid grid-cols-[32px_minmax(0,1fr)_64px] items-center gap-3 border-b border-white/10 px-3 py-2 text-[11px] font-medium text-white/40">
          <span className="text-center">#</span>
          <span>Title</span>
          <span className="flex justify-end pr-2">
            <Clock3 className="size-3.5" />
          </span>
        </div>

        {tracks.map((track, index) => {
          const isCurrentTrack = isCurrentArtist && currentTrackId === track.id;

          const trackIsPlaying = isCurrentTrack && !spotify.state?.paused;

          return (
            <div
              key={track.id}
              className="group grid grid-cols-[32px_minmax(0,1fr)_64px] items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-white/[0.08]"
            >
              <button
                type="button"
                className={cn(
                  "flex items-center justify-center text-xs",
                  isCurrentTrack ? "text-[#00e5a0]" : "text-white/50",
                )}
                onClick={() => void togglePlay(false, track.id)}
                aria-label={trackIsPlaying ? "Pause track" : "Play track"}
              >
                <span
                  className={trackIsPlaying ? "hidden" : "group-hover:hidden"}
                >
                  {index + 1}
                </span>

                <span className={trackIsPlaying ? "block" : "hidden"}>
                  {trackIsPlaying ? (
                    <Pause className="size-4 fill-current text-[#00e5a0]" />
                  ) : (
                    <Play className="size-4 fill-current text-white" />
                  )}
                </span>
              </button>

              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={track.cover || undefined}
                  alt={track.album}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="size-10 shrink-0 rounded-sm bg-white/10 object-cover"
                />

                <div className="min-w-0">
                  <button
                    type="button"
                    className={cn(
                      "block max-w-full truncate text-left text-sm font-medium hover:underline",
                      isCurrentTrack ? "text-[#00e5a0]" : "text-white/90",
                    )}
                    onClick={() => void togglePlay(false, track.id)}
                  >
                    {track.title}
                  </button>

                  <p className="truncate text-xs text-white/50">
                    {track.artist}
                  </p>
                </div>
              </div>

              <span className="text-right text-xs tabular-nums text-white/50">
                {formatDuration(track.duration)}
              </span>
            </div>
          );
        })}

        {tracks.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Disc3 className="mb-3 size-7 text-white/30" />

            <p className="text-sm font-medium text-white/75">No tracks found</p>

            <p className="mt-1 text-xs text-white/40">
              Spotify didn't return any tracks for this artist.
            </p>
          </div>
        )}
      </section>

      {/* Artist albums */}
      {albums.length > 0 && (
        <section className="mb-8 shrink-0 px-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight">Discography</h2>

            <button
              type="button"
              onClick={() => setShowAllAlbums((current) => !current)}
              className="flex items-center gap-1 text-xs font-semibold text-white/50 transition-colors hover:text-white"
            >
              {showAllAlbums ? "Show less" : "Show all"}
            </button>
          </div>

          {showAllAlbums ? (
            <motion.div
              key="albums-grid"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-[repeat(auto-fill,minmax(145px,164px))] gap-2"
            >
              {albumCards.map((album) => (
                <motion.button
                  key={album.id}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => openAlbum(album.id)}
                  className="group min-w-0 rounded-xl border border-white/[0.07] bg-black/15 p-2 text-left transition-colors hover:bg-white/[0.06]"
                >
                  <img
                    src={album.image || undefined}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="mb-2 aspect-square w-full rounded-xl bg-white/10 object-cover"
                  />

                  <p className="truncate text-xs font-semibold text-[#e8dfe0]">
                    {album.name}
                  </p>

                  <p className="mt-1 truncate text-[11px] text-white/55">
                    {album.subtitle}
                  </p>
                </motion.button>
              ))}
            </motion.div>
          ) : (
            <div className="group/albums relative">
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
                {albumCards.map((album, index) => (
                  <SwiperSlide key={album.id} className="!w-[164px]">
                    <motion.button
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.04 }}
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => openAlbum(album.id)}
                      className="group w-full rounded-xl border border-white/[0.07] bg-black/15 p-2 text-left transition-colors hover:bg-white/[0.06]"
                    >
                      <img
                        src={album.image || undefined}
                        alt=""
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="mb-2 aspect-square w-full rounded-xl bg-white/10 object-cover"
                      />

                      <p className="truncate text-xs font-semibold text-[#e8dfe0]">
                        {album.name}
                      </p>

                      <p className="mt-1 truncate text-[11px] text-white/55">
                        {album.subtitle}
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
                  className="pointer-events-auto size-10 rounded-full border border-white/10 bg-zinc-900/90 text-white shadow-xl backdrop-blur-md hover:bg-zinc-800"
                  aria-label="Previous albums"
                >
                  <ChevronLeft className="size-5" />
                </Button>

                <Button
                  ref={nextRef}
                  variant="secondary"
                  size="icon"
                  className="pointer-events-auto size-10 rounded-full border border-white/10 bg-zinc-900/90 text-white shadow-xl backdrop-blur-md hover:bg-zinc-800"
                  aria-label="Next albums"
                >
                  <ChevronRight className="size-5" />
                </Button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
