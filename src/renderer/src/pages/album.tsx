import { useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from "@/components/ui/context-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  Play,
  Pause,
  Search,
  X,
  Check,
  ChevronDown,
  Clock3,
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  UserRound,
  ListMusic,
  Heart,
  HeartOff,
  Bookmark,
  BookmarkCheck,
} from "lucide-react";

import { useContent } from "@/contexts/contentProvider";
import { usePlayback, type LikedTrack } from "@/contexts/playbackContext";

import "@/assets/css/playlist.css";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PlaylistCover } from "@/components/main/playlistCover";

type Track = Pick<
  LikedTrack,
  | "id"
  | "title"
  | "artist"
  | "artistIds"
  | "album"
  | "albumId"
  | "cover"
  | "duration"
>;

interface SpotifyAlbumDetails {
  id: string;
  name: string;
  artist: string;
  artistId: string;
  cover: string;
  releaseDate: string;
  tracks: Track[];
}

type SortOption = "custom" | "artist" | "name" | "length";

const sortLabels: Record<SortOption, string> = {
  custom: "Album order",
  artist: "Artist",
  name: "Name",
  length: "Length",
};

function formatDuration(ms: number) {
  const seconds = Math.round(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function formatAlbumDuration(ms: number) {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  return hours > 0 ? `${hours} hr ${minutes} min` : `${minutes} min`;
}

export function AlbumPage() {
  const playbackLock = useRef(false);

  const {
    spotify,
    likedTracks,
    toggleLike,
    playingPlaylistId,
    isLiked,
    playQueue,
  } = usePlayback();

  const {
    openAlbumId,
    setOpenArtistId,
    setCurrentPage,
    playlists,
    addTrackToPlaylist,
    savedAlbums,
    toggleSavedAlbum,
    addRecentlyPlayed,
  } = useContent();

  const [album, setAlbum] = useState<SpotifyAlbumDetails | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("custom");
  const [ascending, setAscending] = useState(true);

  const [playlistSearch, setPlaylistSearch] = useState("");

  const filteredPlaylists = playlists.filter((playlist) =>
    playlist.name.toLowerCase().includes(playlistSearch.toLowerCase()),
  );

  const handleAddToPlaylist = (playlistId: string, track: Track) => {
    const success = addTrackToPlaylist(playlistId, track);

    if (!success) {
      console.error("Failed to add track to playlist.");
    }
  };

  const addToLikedSongs = (track: Track) => {
    if (!isLiked(track.id)) {
      toggleLike(track);
    }
  };

  const removeFromLikedSongs = (trackId: string) => {
    const likedTrack = likedTracks.find((item) => item.id === trackId);

    if (likedTrack) {
      toggleLike(likedTrack);
    }
  };

  useEffect(() => {
    if (!openAlbumId) {
      setCurrentPage("home");
      return;
    }

    let cancelled = false;

    const loadAlbum = async () => {
      setLoading(true);

      // Use cached album details if available.
      const cachedAlbum = savedAlbums.find((item) => item.id === openAlbumId);

      if (cachedAlbum) {
        setAlbum(cachedAlbum);
        setTracks(cachedAlbum.tracks);
        setLoading(false);
        return;
      }

      setAlbum(null);
      setTracks([]);

      try {
        const result = await window.electronAPI.spotify.getAlbum(openAlbumId);

        if (cancelled) return;

        setAlbum(result);
        setTracks(result.tracks);
      } catch (error) {
        console.error("Failed to load album:", error);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadAlbum();

    return () => {
      cancelled = true;
    };
  }, [openAlbumId, savedAlbums, setCurrentPage]);

  const filteredTracks = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = tracks.filter(
      (track) =>
        track.title.toLowerCase().includes(query) ||
        track.artist.toLowerCase().includes(query),
    );

    if (sortBy === "custom") return result;

    return [...result].sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case "artist":
          comparison = a.artist.localeCompare(b.artist);
          break;
        case "name":
          comparison = a.title.localeCompare(b.title);
          break;
        case "length":
          comparison = a.duration - b.duration;
          break;
      }

      return ascending ? comparison : -comparison;
    });
  }, [tracks, search, sortBy, ascending]);

  const totalDuration = tracks.reduce(
    (total, track) => total + track.duration,
    0,
  );

  const currentTrackId = spotify.state?.track_window.current_track.id ?? null;

  const isCurrentAlbum = playingPlaylistId === openAlbumId;

  const isPlaying = isCurrentAlbum && !spotify.state?.paused;

  const togglePlay = async (trackId?: string) => {
    if (playbackLock.current || !openAlbumId || !album) return;

    playbackLock.current = true;

    try {
      if (!trackId && isCurrentAlbum && currentTrackId) {
        if (spotify.state?.paused) {
          await spotify.resume();
        } else {
          await spotify.pause();
        }

        return;
      }

      if (trackId && isCurrentAlbum && currentTrackId === trackId) {
        if (spotify.state?.paused) {
          await spotify.resume();
        } else {
          await spotify.pause();
        }

        return;
      }

      const startIndex = trackId
        ? tracks.findIndex((track) => track.id === trackId)
        : 0;

      if (startIndex < 0 || !tracks.length) return;

      await playQueue(tracks, startIndex, openAlbumId);

      if (trackId) {
        const track = tracks[startIndex];

        addRecentlyPlayed({
          id: track.id,
          title: track.title,
          image: track.cover || album.cover,
          type: "song",
        });
      } else {
        addRecentlyPlayed({
          id: album.id,
          title: album.name,
          image: album.cover,
          type: "album",
        });
      }
    } catch (error) {
      console.error("Album playback error:", error);
    } finally {
      playbackLock.current = false;
    }
  };

  const isAlbumSaved = savedAlbums.some(
    (savedAlbum) => savedAlbum.id === album?.id,
  );

  if (loading) {
    return (
      <div className="flex min-h-full items-center justify-center text-sm text-white/50">
        Loading album...
      </div>
    );
  }

  if (!album) {
    return (
      <div className="flex min-h-full flex-col items-center justify-center gap-2 text-center">
        <p className="text-sm font-medium text-white/75">Album unavailable</p>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCurrentPage("home")}
        >
          Go back
        </Button>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-full flex-col overflow-visible text-white">
      {/* Album header */}
      <section className="relative shrink-0">
        <div className="absolute inset-0 bg-black/15" />

        <div className="relative flex min-h-[220px] items-end gap-4 px-6 pb-4 pt-10">
          <img
            src={album.cover}
            alt={album.name}
            className="size-[180px] shrink-0 rounded-xl object-cover shadow-xl"
          />

          <div className="flex min-w-0 flex-col justify-end gap-2 pb-1">
            <span className="text-xs font-medium text-white/75 truncate">
              Album
            </span>

            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl truncate">
              {album.name}
            </h1>

            <button
              type="button"
              className="flex w-fit items-center gap-1 text-sm font-medium text-white/75 hover:text-white hover:underline"
              onClick={() => {
                setOpenArtistId(album.artistId);
                setCurrentPage("artist");
              }}
            >
              <UserRound className="size-4" />
              {album.artist}
            </button>

            <div className="flex flex-row items-center gap-2 text-xs text-white/60">
              {album.releaseDate && (
                <>
                  <span>{album.releaseDate.slice(0, 4)}</span>
                  <span>•</span>
                </>
              )}

              <span>
                {tracks.length} song{tracks.length !== 1 ? "s" : ""}
              </span>

              <span>•</span>

              <span>{formatAlbumDuration(totalDuration)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Album actions */}
      <div className="flex flex-row gap-2 shrink-0 items-center px-5 py-4">
        <Button
          size="icon"
          className="size-10 rounded-xl bg-[#fa9fa2] text-black hover:bg-[#ffb1b3]"
          onClick={() => void togglePlay()}
          aria-label={isPlaying ? "Pause album" : "Play album"}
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
          onClick={() => toggleSavedAlbum(album)}
          disabled={!album}
          className="size-10 rounded-xl text-white/70 hover:bg-white/10 hover:text-white"
          title={
            isAlbumSaved ? "Remove from Your Library" : "Save to Your Library"
          }
        >
          {isAlbumSaved ? (
            <BookmarkCheck className="size-5" />
          ) : (
            <Bookmark className="size-5" />
          )}
        </Button>
      </div>

      {/* Track list toolbar */}
      <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-3">
        <div className="flex min-w-0 flex-1 items-center">
          {searchOpen ? (
            <div className="flex w-full max-w-xs items-center gap-2">
              <Search className="size-4 shrink-0 text-white/50" />

              <Input
                autoFocus
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search songs or artists"
                className="h-8 rounded-xl border-white/10 bg-white/[0.06] text-sm placeholder:text-white/40 focus-visible:ring-white/20"
              />

              <Button
                variant="ghost"
                size="icon"
                className="size-8 shrink-0 rounded-xl text-white/50 hover:bg-white/10 hover:text-white"
                onClick={() => {
                  setSearch("");
                  setSearchOpen(false);
                }}
                aria-label="Close search"
              >
                <X className="size-4" />
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              className="size-8 rounded-xl text-white/50 hover:bg-white/10 hover:text-white"
              onClick={() => setSearchOpen(true)}
              aria-label="Search album"
              title="Search album"
            >
              <Search className="size-4" />
            </Button>
          )}
        </div>

        <div className="flex shrink-0 items-center">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 gap-2 rounded-xl text-xs text-white/70 hover:bg-white/10 hover:text-white"
              >
                {sortLabels[sortBy]}
                <ChevronDown className="size-3.5" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              className="w-48 rounded-xl border border-white/10 bg-black/20 p-1 text-white shadow-xl backdrop-blur-xl"
            >
              <DropdownMenuLabel className="px-2 py-1.5 text-xs text-white/40">
                Sort by
              </DropdownMenuLabel>

              <DropdownMenuSeparator className="bg-white/10" />

              {(Object.keys(sortLabels) as SortOption[]).map((option) => (
                <DropdownMenuItem
                  key={option}
                  onClick={() => setSortBy(option)}
                  className="cursor-pointer justify-between rounded-xl text-white/75 focus:bg-white/10 focus:text-white"
                >
                  {sortLabels[option]}
                  {sortBy === option && (
                    <Check className="size-4 text-[#fa9fa2]" />
                  )}
                </DropdownMenuItem>
              ))}

              {sortBy !== "custom" && (
                <>
                  <DropdownMenuSeparator className="bg-white/10" />

                  <DropdownMenuItem
                    onClick={() => setAscending((value) => !value)}
                    className="cursor-pointer justify-between rounded-xl text-white/75 focus:bg-white/10 focus:text-white"
                  >
                    {ascending ? "Ascending" : "Descending"}
                    {!ascending ? (
                      <ArrowDownWideNarrow className="size-4" />
                    ) : (
                      <ArrowUpWideNarrow className="size-4" />
                    )}
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Track list */}
      <div className="pb-6">
        <div className="grid grid-cols-[32px_minmax(0,1fr)_64px] items-center gap-3 border-b border-white/10 bg-black/15 px-3 py-2 text-[11px] font-medium text-white/45">
          <span className="text-center">#</span>
          <span>Title</span>
          <span className="flex justify-end pr-2">
            <Clock3 className="size-3.5" />
          </span>
        </div>

        {filteredTracks.map((track, index) => {
          const isCurrentTrack = isCurrentAlbum && currentTrackId === track.id;

          const trackIsPlaying = isCurrentTrack && !spotify.state?.paused;

          return (
            <ContextMenu key={track.id}>
              <ContextMenuTrigger asChild>
                <div className="group grid grid-cols-[32px_minmax(0,1fr)_64px] items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-white/[0.08]">
                  <button
                    type="button"
                    className={cn(
                      "flex items-center justify-center text-xs",
                      isCurrentTrack ? "text-[#fa9fa2]" : "text-white/50",
                    )}
                    onClick={() => void togglePlay(track.id)}
                    aria-label={trackIsPlaying ? "Pause track" : "Play track"}
                  >
                    <span
                      className={
                        trackIsPlaying ? "hidden" : "group-hover:hidden"
                      }
                    >
                      {index + 1}
                    </span>

                    <span
                      className={
                        trackIsPlaying ? "block" : "hidden group-hover:block"
                      }
                    >
                      {trackIsPlaying ? (
                        <Pause className="size-4 fill-current text-[#fa9fa2]" />
                      ) : (
                        <Play className="size-4 fill-current text-white" />
                      )}
                    </span>
                  </button>

                  <div className="flex min-w-0 items-center gap-2.5">
                    <img
                      src={track.cover || album.cover}
                      alt={track.album}
                      className="size-10 shrink-0 rounded-sm object-cover"
                    />

                    <div className="min-w-0">
                      <button
                        type="button"
                        className={cn(
                          "block max-w-full truncate text-left text-xs font-medium transition-colors hover:underline",
                          isCurrentTrack ? "text-[#fa9fa2]" : "text-white/90",
                        )}
                        onClick={() => void togglePlay(track.id)}
                      >
                        {track.title}
                      </button>

                      <button
                        type="button"
                        className="block max-w-full truncate text-left text-[11px] text-white/50 hover:underline"
                        onClick={() => {
                          setOpenArtistId(album.artistId);
                          setCurrentPage("artist");
                        }}
                      >
                        {track.artist}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs tabular-nums text-white/55">
                      {formatDuration(track.duration)}
                    </span>
                  </div>
                </div>
              </ContextMenuTrigger>

              <ContextMenuContent className="w-52 rounded-xl border border-white/10 bg-black/20 p-1 text-white shadow-xl backdrop-blur-xl">
                <ContextMenuSub>
                  <ContextMenuSubTrigger className="cursor-pointer gap-2 rounded-xl focus:bg-white/10 hover:bg-white/10 focus:text-white">
                    <ListMusic className="size-4" />
                    Add to playlist
                  </ContextMenuSubTrigger>

                  <ContextMenuSubContent
                    align="start"
                    sideOffset={6}
                    avoidCollisions
                    collisionPadding={12}
                    className="z-[100] w-60 rounded-xl border border-white/10 bg-black/20 p-2 text-white shadow-xl backdrop-blur-xl"
                  >
                    <div className="relative mb-2">
                      <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-white/40" />

                      <Input
                        value={playlistSearch}
                        onChange={(event) =>
                          setPlaylistSearch(event.target.value)
                        }
                        onKeyDown={(event) => event.stopPropagation()}
                        placeholder="Search playlists"
                        className="h-9 rounded-xl border-white/10 bg-white/5 pl-8 text-sm text-white placeholder:text-white/40 focus-visible:ring-0"
                      />
                    </div>

                    <div className="max-h-52 overflow-y-auto">
                      {filteredPlaylists.length > 0 ? (
                        filteredPlaylists.map((playlist) => (
                          <ContextMenuItem
                            key={playlist.id}
                            onSelect={() => {
                              handleAddToPlaylist(playlist.id, track);
                              setPlaylistSearch("");
                            }}
                            className="cursor-pointer gap-2 rounded-xl focus:bg-white/10 focus:text-white"
                          >
                            <PlaylistCover
                              playlistId={playlist.id}
                              className="rounded-sm"
                              size={35}
                              tracks={playlist.tracks}
                            />

                            <span className="truncate">{playlist.name}</span>
                          </ContextMenuItem>
                        ))
                      ) : (
                        <p className="px-2 py-4 text-center text-xs text-white/40">
                          No playlists found
                        </p>
                      )}
                    </div>
                  </ContextMenuSubContent>
                </ContextMenuSub>

                <ContextMenuItem
                  onSelect={() => {
                    if (isLiked(track.id)) {
                      removeFromLikedSongs(track.id);
                    } else {
                      addToLikedSongs(track);
                    }
                  }}
                  className="cursor-pointer gap-0.5 rounded-xl focus:bg-white/10"
                >
                  {isLiked(track.id) ? (
                    <>
                      <HeartOff className="mr-2 size-4" />
                      Remove from Liked Songs
                    </>
                  ) : (
                    <>
                      <Heart className="mr-2 size-4" />
                      Add to Liked Songs
                    </>
                  )}
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          );
        })}

        {filteredTracks.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Search className="mb-3 size-7 text-white/30" />

            <p className="text-sm font-medium text-white/75">
              {search ? "No songs found" : "No songs in this album"}
            </p>

            <p className="mt-1 text-xs text-white/40">
              {search
                ? "Try another song title or artist."
                : "Tracks will appear here once the album is loaded."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
