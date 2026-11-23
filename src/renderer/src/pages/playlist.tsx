import { useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from "@/components/ui/context-menu";

import {
  Play,
  Pause,
  MoreHorizontal,
  Search,
  X,
  Check,
  ChevronDown,
  Clock3,
  ListMusic,
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  HeartOff,
  Heart,
  Trash,
} from "lucide-react";

import { useContent } from "@/contexts/contentProvider";
import { usePlayback, type LikedTrack } from "@/contexts/playbackContext";

import "@/assets/css/playlist.css";

import { PlaylistCover } from "@/components/main/playlistCover";
import LikedSongsCover from "@/components/main/likedSongsCover";

import type { StoredPlaylist } from "@/utils/playlistHandler";

import { EditPlaylistDetails } from "@/components/main/playlistEdit";

type SortOption =
  | "custom"
  | "artist"
  | "name"
  | "album"
  | "dateAdded"
  | "length";

type Track = Pick<
  LikedTrack,
  | "id"
  | "title"
  | "artist"
  | "artistIds"
  | "album"
  | "albumId"
  | "cover"
  | "dateAdded"
  | "duration"
>;

const sortLabels: Record<SortOption, string> = {
  custom: "Custom order",
  artist: "Artist",
  name: "Name",
  album: "Album",
  dateAdded: "Date added",
  length: "Length",
};

function formatDuration(ms: number) {
  const seconds = Math.round(ms / 1000);

  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function formatDate(date: string) {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function PlaylistPage() {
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
    openPlaylistId,
    playlists,
    deletePlaylist,
    removeTrackFromPlaylist,
    addTrackToPlaylist,
    setOpenAlbumId,
    setOpenArtistId,
    setCurrentPage,
    addRecentlyPlayed,
  } = useContent();

  const [playlist, setPlaylist] = useState<StoredPlaylist>();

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

  const [tracks, setTracks] = useState<Track[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("custom");
  const [ascending, setAscending] = useState(true);

  const [edit, setEdit] = useState(false);

  // Fetch tracks for a Spotify playlist.
  const fetchTracks = async (_: string): Promise<Track[]> => {
    // TODO: Fetch tracks from Spotify using playlistId.
    return [];
  };

  useEffect(() => {
    if (!openPlaylistId) {
      setCurrentPage("home");
    }
  }, [openPlaylistId, setCurrentPage]);

  // Load tracks whenever the selected playlist or its data changes.
  useEffect(() => {
    let cancelled = false;

    const loadTracks = async () => {
      setTracks([]);

      if (!openPlaylistId) return;

      // 1. Liked Songs
      if (openPlaylistId === "liked-songs") {
        setTracks(likedTracks);
        return;
      }

      // 2. Locally saved playlist
      const savedPlaylist = playlists.find(
        (playlist) => playlist.id === openPlaylistId,
      );

      if (savedPlaylist) {
        setPlaylist(savedPlaylist);
        setTracks(savedPlaylist.tracks);
        return;
      }

      // 3. Spotify playlist (not implemented yet)
      try {
        const fetchedTracks = await fetchTracks(openPlaylistId);

        if (!cancelled) {
          setTracks(fetchedTracks);
        }
      } catch (error) {
        console.error("Failed to load playlist tracks:", error);

        if (!cancelled) {
          setTracks([]);
        }
      }
    };

    void loadTracks();

    return () => {
      cancelled = true;
    };
  }, [openPlaylistId, likedTracks, playlists]);

  const filteredTracks = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = tracks.filter((track) => {
      return (
        track.title.toLowerCase().includes(query) ||
        track.artist.toLowerCase().includes(query)
      );
    });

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
        case "album":
          comparison = a.album.localeCompare(b.album);
          break;
        case "dateAdded":
          comparison = (a.dateAdded ?? "").localeCompare(b.dateAdded ?? "");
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

  const totalSeconds = Math.floor(totalDuration / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  const totalDurationText =
    hours > 0 ? `${hours} hr ${minutes} min` : `${minutes} min`;

  const togglePlay = async (trackId?: string) => {
    if (playbackLock.current) return;

    playbackLock.current = true;

    try {
      const currentTrackId = spotify.state?.track_window.current_track.id;
      const isSamePlaylist = playingPlaylistId === openPlaylistId;

      if (!trackId && isSamePlaylist && currentTrackId) {
        if (spotify.state?.paused) {
          await spotify.resume();

          addRecentlyPlayed({
            id: openPlaylistId!,
            title:
              openPlaylistId === "liked-songs"
                ? "Liked Songs"
                : (playlist?.name ?? "My Playlist"),
            image: coverImages[0]?.cover ?? "",
            type: "playlist",
          });
        } else {
          await spotify.pause();
        }

        return;
      }

      if (trackId && isSamePlaylist && currentTrackId === trackId) {
        if (spotify.state?.paused) {
          await spotify.resume();

          const track = tracks.find((item) => item.id === trackId);

          if (track) {
            addRecentlyPlayed({
              id: track.id,
              title: track.title,
              image: track.cover,
              type: "song",
            });
          }
        } else {
          await spotify.pause();
        }

        return;
      }

      const startIndex = trackId
        ? tracks.findIndex((item) => item.id === trackId)
        : 0;

      if (startIndex < 0 || !tracks.length || !openPlaylistId) return;

      await playQueue(tracks, startIndex, openPlaylistId);

      if (trackId) {
        const track = tracks[startIndex];

        addRecentlyPlayed({
          id: track.id,
          title: track.title,
          image: track.cover,
          type: "song",
        });
      } else {
        addRecentlyPlayed({
          id: openPlaylistId,
          title:
            openPlaylistId === "liked-songs"
              ? "Liked Songs"
              : (playlist?.name ?? "My Playlist"),
          image: coverImages[0]?.cover ?? "",
          type: "playlist",
        });
      }
    } catch (error) {
      console.error("Playlist playback error:", error);
    } finally {
      playbackLock.current = false;
    }
  };

  const addToLikedSongs = (trackId: string) => {
    const selectedTrack = tracks.find((item) => item.id === trackId);

    if (selectedTrack && !isLiked(trackId)) {
      toggleLike(selectedTrack);
    }
  };

  const removeFromLikedSongs = (trackId: string) => {
    const likedTrack = likedTracks.find((item) => item.id === trackId);

    if (likedTrack) {
      toggleLike(likedTrack);
    }
  };

  const coverImages = tracks.slice(0, 4);

  const currentTrackId = spotify.state?.track_window.current_track.id ?? null;

  const hasCurrentPlaylistPlayback =
    playingPlaylistId === openPlaylistId && currentTrackId !== null;

  const isCurrentPlaylistPlaying =
    hasCurrentPlaylistPlayback && !spotify.state?.paused;

  const canEditPlaylist =
    playlist && !playlist?.creatorId && openPlaylistId !== "liked-songs";

  return (
    <div className="relative flex min-h-full flex-col overflow-visible text-white">
      {/* Playlist header */}
      <section className="relative shrink-0">
        <div className="absolute inset-0 bg-black/15" />

        <div className="relative flex min-h-[220px] items-end pt-10 pb-4 px-6 gap-4">
          {openPlaylistId === "liked-songs" ? (
            <LikedSongsCover className="size-[150px]" />
          ) : (
            <PlaylistCover
              playlistId={openPlaylistId ?? ""}
              tracks={coverImages}
              size={180}
            />
          )}

          <div className="flex min-w-0 flex-col justify-end gap-2 pb-1">
            <span className="text-xs font-medium text-white/75">
              {playlist?.creatorId ? "Playlist" : "Private Playlist"}
            </span>

            <h1
              className={cn(
                "text-4xl font-bold tracking-tight sm:text-5xl",
                canEditPlaylist ? "cursor-pointer" : "cursor-default",
              )}
              onClick={() => {
                if (canEditPlaylist) {
                  setEdit(true);
                }
              }}
            >
              {openPlaylistId === "liked-songs"
                ? "Liked Songs"
                : (playlist?.name ?? "My Playlist")}
            </h1>

            {/* Description */}
            {playlist?.description && (
              <h2 className="truncate text-white/60">{playlist.description}</h2>
            )}

            <div className="flex items-center gap-2 text-xs text-white/70">
              <span className="font-semibold text-white hover:underline cursor-pointer">
                {!playlist?.creatorId || openPlaylistId === "liked-songs"
                  ? "You"
                  : "account_name"}
              </span>
              <span>•</span>
              <span>
                {tracks.length} song{tracks.length !== 1 ? "s" : ""}
              </span>
              <span>•</span>
              <span>{totalDurationText}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Playlist actions */}
      <div className="flex shrink-0 items-center justify-between px-5 py-4">
        <div className="flex w-full items-center justify-between gap-3">
          <Button
            size="icon"
            className="size-10 rounded-xl bg-[#fa9fa2] text-black hover:bg-[#ffb1b3]"
            onClick={() => void togglePlay()}
            aria-label={
              isCurrentPlaylistPlaying ? "Pause playlist" : "Play playlist"
            }
          >
            {isCurrentPlaylistPlaying ? (
              <Pause className="size-5 fill-current" />
            ) : (
              <Play className="size-5 fill-current" />
            )}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-9 rounded-xl text-white/70 hover:bg-white/10 hover:text-white"
                aria-label="Playlist options"
              >
                <MoreHorizontal className="size-5" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="start"
              className="w-52 rounded-xl border border-white/10 bg-black/20 p-1 text-white shadow-xl backdrop-blur-xl"
            >
              <DropdownMenuItem
                className="cursor-pointer rounded-xl text-white/75 focus:bg-white/10 focus:text-white data-[highlighted]:bg-white/10 data-[highlighted]:text-white"
                onClick={() => {
                  setSearch("");
                  setSortBy("custom");
                  setAscending(true);
                }}
              >
                <ListMusic className="mr-2 size-4" />
                Reset playlist view
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer rounded-xl text-white/75 focus:bg-white/10 focus:text-white data-[highlighted]:bg-white/10 data-[highlighted]:text-white"
                onClick={() => {
                  deletePlaylist(openPlaylistId);
                  setCurrentPage("home");
                }}
              >
                <Trash className="mr-2 size-4" />
                Delete Playlist
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Song list toolbar */}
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
              aria-label="Search playlist"
              title="Search playlist"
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
                  className="cursor-pointer justify-between rounded-xl text-white/75 focus:bg-white/10 focus:text-white data-[highlighted]:bg-white/10 data-[highlighted]:text-white"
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
                    className="cursor-pointer justify-between rounded-xl text-white/75 focus:bg-white/10 focus:text-white data-[highlighted]:bg-white/10 data-[highlighted]:text-white"
                  >
                    {ascending ? "Ascending" : "Descending"}
                    {!ascending ? (
                      <ArrowDownWideNarrow className="size-4 text-[#fff]" />
                    ) : (
                      <ArrowUpWideNarrow className="size-4 text-[#fff]" />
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
        <div className="playlist-track-grid sticky top-0 z-20 items-center gap-3 border-b border-white/10 bg-black/15 px-3 py-2 text-[11px] font-medium text-white/45 backdrop-blur-xl">
          <span className="text-center">#</span>
          <span>Title</span>
          <span id="trackListAlbum" className="min-w-0">
            Album
          </span>
          <span id="trackListDateAdded" className="min-w-0">
            Date added
          </span>
          <span className="flex justify-end pr-2">
            <Clock3 className="size-3.5" />
          </span>
        </div>

        {filteredTracks.map((track, index) => {
          const isCurrentTrack =
            playingPlaylistId === openPlaylistId &&
            spotify.state?.track_window.current_track.id === track.id;

          const isPlaying = isCurrentTrack && !spotify.state?.paused;

          return (
            <ContextMenu key={track.id}>
              <ContextMenuTrigger asChild>
                <div className="playlist-track-grid group items-center gap-3 rounded-md px-3 py-2 transition-colors hover:bg-white/[0.08]">
                  <button
                    className={cn(
                      "flex items-center justify-center text-xs",
                      isCurrentTrack ? "text-[#fa9fa2]" : "text-white/50",
                    )}
                    onClick={() => togglePlay(track.id)}
                    aria-label={isPlaying ? "Pause track" : "Play track"}
                  >
                    <span
                      className={isPlaying ? "hidden" : "group-hover:hidden"}
                    >
                      {index + 1}
                    </span>

                    <span
                      className={
                        isPlaying ? "block" : "hidden group-hover:block"
                      }
                    >
                      {isPlaying ? (
                        <Pause className="size-4 fill-current text-[#fa9fa2]" />
                      ) : (
                        <Play className="size-4 fill-current text-white" />
                      )}
                    </span>
                  </button>

                  <div className="flex min-w-0 items-center gap-2.5">
                    <img
                      src={track.cover}
                      alt={track.album}
                      className="size-10 shrink-0 rounded-sm object-cover"
                    />

                    <div className="min-w-0">
                      <button
                        className={`block max-w-full truncate text-left text-xs font-medium transition-colors cursor-pointer hover:underline ${
                          isCurrentTrack || isPlaying
                            ? "text-[#fa9fa2]"
                            : "text-white/90"
                        }`}
                        onClick={() => {
                          if (track.albumId) {
                            setOpenAlbumId(track.albumId);
                            setCurrentPage("album");
                          } else {
                            if (
                              !track?.artistIds ||
                              track.artistIds.length === 0
                            )
                              return;
                            setOpenArtistId(track?.artistIds[0]);
                            setCurrentPage("artist");
                          }
                        }}
                      >
                        {track.title}
                      </button>

                      <span
                        className="block truncate text-[11px] text-white/50 hover:underline cursor-pointer"
                        onClick={() => {
                          if (!track?.artistIds || track.artistIds.length === 0)
                            return;
                          setOpenArtistId(track?.artistIds[0]);
                          setCurrentPage("artist");
                        }}
                      >
                        {track.artist}
                      </span>
                    </div>
                  </div>

                  <span
                    id="trackListAlbum"
                    className="min-w-0 truncate text-xs text-white/65 cursor-pointer hover:underline"
                    onClick={() => {
                      if (track.albumId) {
                        setOpenAlbumId(track.albumId);
                        setCurrentPage("album");
                      } else {
                        if (!track?.artistIds || track.artistIds.length === 0)
                          return;
                        setOpenArtistId(track?.artistIds[0]);
                        setCurrentPage("artist");
                      }
                    }}
                  >
                    {track.album}
                  </span>

                  <span
                    id="trackListDateAdded"
                    className="min-w-0 truncate text-xs text-white/50"
                  >
                    {formatDate(track?.dateAdded ?? "")}
                  </span>

                  <div className="flex items-center justify-end gap-2">
                    <span className="text-xs tabular-nums text-white/55">
                      {formatDuration(track.duration)}
                    </span>
                  </div>
                </div>
              </ContextMenuTrigger>

              {openPlaylistId === "liked-songs" ? (
                <ContextMenuContent className="w-52 rounded-xl border border-white/10 bg-black/20 backdrop-blur-xl p-1 text-white shadow-xl">
                  <ContextMenuSub>
                    <ContextMenuSubTrigger className="cursor-pointer gap-2 rounded-xl hover:bg-white/10 focus:text-white">
                      <ListMusic className="size-4" />
                      Add to playlist
                    </ContextMenuSubTrigger>

                    <ContextMenuSubContent
                      align="start"
                      sideOffset={6}
                      avoidCollisions
                      collisionPadding={12}
                      className="z-[100] w-60 rounded-xl border border-white/10 bg-black/20 backdrop-blur-xl p-2 text-white shadow-xl"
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
                    onSelect={() => removeFromLikedSongs(track.id)}
                    className="cursor-pointer rounded-xl text-red-400 focus:bg-red-500/10 focus:text-red-400 flex flex-row justify-center items-center gap-0.5"
                  >
                    <HeartOff className="mr-2 size-4" />
                    Remove from Liked Songs
                  </ContextMenuItem>
                </ContextMenuContent>
              ) : (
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
                      className="z-[100] w-60 rounded-xl border border-white/10 bg-black/20 backdrop-blur-xl p-2 text-white shadow-xl"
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
                        addToLikedSongs(track.id);
                      }
                    }}
                    className="cursor-pointer rounded-xl focus:bg-white/10 flex flex-row justify-start items-center gap-0.5"
                  >
                    {isLiked(track.id) ? (
                      <>
                        <HeartOff className="mr-2 size-4 line-clamp-1" />
                        Remove from Liked Songs
                      </>
                    ) : (
                      <>
                        <Heart className="mr-2 size-4" />
                        Add to Liked Songs
                      </>
                    )}
                  </ContextMenuItem>

                  <ContextMenuItem
                    onSelect={() =>
                      removeTrackFromPlaylist(openPlaylistId!, track.id)
                    }
                    className="cursor-pointer rounded-xl text-red-400 focus:bg-red-500/10 focus:text-red-400 flex flex-row justify-start items-center gap-0.5"
                  >
                    <Trash className="mr-2 size-4" />
                    Remove from Playlist
                  </ContextMenuItem>
                </ContextMenuContent>
              )}
            </ContextMenu>
          );
        })}

        {filteredTracks.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Search className="mb-3 size-7 text-white/30" />

            <p className="text-sm font-medium text-white/75">
              {search ? "No songs found" : "No songs in this playlist"}
            </p>

            <p className="mt-1 text-xs text-white/40">
              {search
                ? "Try another song title or artist."
                : "Songs will appear here once the playlist is loaded."}
            </p>
          </div>
        )}
      </div>
      <EditPlaylistDetails
        playlistId={openPlaylistId ?? ""}
        edit={edit}
        setEdit={setEdit}
      />
    </div>
  );
}
