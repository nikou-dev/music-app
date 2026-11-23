import { useState } from "react";

import { motion } from "motion/react";

import { Loader2, Check } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  PlusCircle,
  Pause,
  Play,
  Search,
  ListMusic,
  Heart,
  Music2,
  Disc3,
  UserRound,
} from "lucide-react";

import { usePlayback } from "@/contexts/playbackContext";
import { useContent } from "@/contexts/contentProvider";

import { PlaylistCover } from "../playlistCover";

interface SearchResultType {
  added: boolean;
  item: SpotifySearchItem;
  onAdd?: (track: SpotifySearchTrack) => void;
}

export function SearchResult({ added, item, onAdd }: SearchResultType) {
  const {
    addTrackToPlaylist,
    playlists,
    setOpenAlbumId,
    setOpenArtistId,
    setCurrentPage,
    saveSpotifyPlaylist,
    addRecentlyPlayed,
  } = useContent();

  const { spotify, track: playingTrack, setPlayingPlaylistId } = usePlayback();

  const [savingPlaylist, setSavingPlaylist] = useState(false);

  const [playCooldown, setPlayCooldown] = useState(false);
  const [playlistSearch, setPlaylistSearch] = useState("");

  const filteredPlaylists = playlists.filter((playlist) =>
    playlist.name.toLowerCase().includes(playlistSearch.toLowerCase()),
  );

  const isTrack = item.type === "track";
  const track = isTrack ? item.data : null;

  const isPlaylist = item.type === "playlist";

  const isSaved =
    isPlaylist &&
    playlists.some((playlist) => playlist.spotifyId === item.data.id);

  const paused = spotify.state?.paused ?? true;
  const isCurrentTrack = track !== null && playingTrack?.id === track.id;

  const handleArtistNavigate = () => {
    const artistId =
      item.type === "track" || item.type === "album"
        ? item.data.artistId
        : item.type === "artist"
          ? item.data.id
          : null;

    if (!artistId) return;

    setOpenArtistId(artistId);
    setCurrentPage("artist");
  };

  const handleSavePlaylist = async () => {
    if (item.type !== "playlist" || savingPlaylist || isSaved) return;

    setSavingPlaylist(true);

    try {
      const playlist = await window.electronAPI.spotify.getPlaylist(
        item.data.id,
      );

      const success = saveSpotifyPlaylist(playlist);

      if (!success) {
        console.error("Failed to save Spotify playlist.");
      }
    } catch (error) {
      console.error("Failed to save Spotify playlist:", error);
    } finally {
      setSavingPlaylist(false);
    }
  };

  const handlePlay = async () => {
    if (!track || playCooldown || !spotify.isReady) return;

    if (isCurrentTrack) {
      try {
        if (paused) {
          await spotify.resume();

          addRecentlyPlayed({
            id: track.id,
            title: track.title,
            image: track.cover,
            type: "song",
          });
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
      await spotify.playTrack(track.id);

      addRecentlyPlayed({
        id: track.id,
        title: track.title,
        image: track.cover,
        type: "song",
      });
    } catch (error) {
      console.error("Failed to play track:", error);
    } finally {
      setTimeout(() => {
        setPlayCooldown(false);
      }, 1000);
    }
  };

  const handleAddToPlaylist = (playlistId: string) => {
    if (!track) return;

    const success = addTrackToPlaylist(playlistId, track);

    if (!success) {
      console.error("Failed to add track to playlist.");
    }
  };

  const handleNavigate = () => {
    switch (item.type) {
      case "track":
        setOpenAlbumId(item.data.albumId);
        setCurrentPage("album");
        break;

      case "artist":
        setOpenArtistId(item.data.id);
        setCurrentPage("artist");
        break;

      case "album":
        setOpenAlbumId(item.data.id);
        setCurrentPage("album");
        break;

      case "playlist":
        break;
    }
  };

  const title = item.data.title;
  const cover = item.data.cover;

  const subtitle = (() => {
    switch (item.type) {
      case "track":
        return `Song · ${item.data.artist}`;
      case "artist":
        return "Artist";
      case "album":
        return `Album · ${item.data.artist}`;
      case "playlist":
        return `Playlist · ${item.data.owner}`;
    }
  })();

  const ResultIcon = {
    track: Music2,
    artist: UserRound,
    album: Disc3,
    playlist: ListMusic,
  }[item.type];

  if (item.type === "playlist") return null;

  return (
    <motion.div
      whileHover={{ backgroundColor: "rgba(255,255,255,0.07)" }}
      transition={{ duration: 0.15 }}
      className="group flex min-h-[64px] items-center gap-3 rounded-xl px-2 py-2"
    >
      <div className="relative">
        <img
          src={cover || undefined}
          alt=""
          className="size-12 shrink-0 rounded-sm bg-white/10 object-cover"
        />

        {isTrack && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute inset-0 size-full cursor-pointer bg-transparent opacity-0 transition-opacity duration-300 hover:bg-transparent hover:opacity-100"
            onClick={() => void handlePlay()}
            disabled={playCooldown || !spotify.isReady}
          >
            {isCurrentTrack && !paused ? (
              <Pause fill="#fff" stroke="#fff" />
            ) : (
              <Play fill="#fff" stroke="#fff" />
            )}
          </Button>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p
          className="cursor-pointer truncate text-sm font-medium text-white hover:underline"
          onClick={handleNavigate}
        >
          {title}
        </p>

        <p
          className="flex cursor-pointer items-center gap-1.5 truncate text-sm text-white/60 hover:underline"
          onClick={handleArtistNavigate}
        >
          <ResultIcon className="size-3.5 shrink-0" />
          <span className="truncate">{subtitle}</span>
        </p>
      </div>

      {isTrack && track && (
        <DropdownMenu
          onOpenChange={(open) => {
            if (!open) setPlaylistSearch("");
          }}
        >
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title="More options"
              className="!size-8 shrink-0 rounded-full p-0 text-white/50 transition-all hover:scale-110 hover:bg-white/10 hover:text-white"
            >
              <PlusCircle className="size-[19px]" strokeWidth={1.8} />
            </Button>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            className="w-56 rounded-xl border-white/10 bg-black/40 text-white"
          >
            <DropdownMenuLabel className="max-w-full truncate text-xs font-normal text-white/50">
              {track.title}
            </DropdownMenuLabel>

            <DropdownMenuSeparator className="bg-white/10" />

            <DropdownMenuItem
              onSelect={() => onAdd?.(track)}
              className="cursor-pointer gap-2 rounded-xl focus:bg-white/10 focus:text-white"
            >
              <Heart
                className="size-4"
                fill={added ? "currentColor" : "none"}
              />
              {added ? "Remove from Liked Songs" : "Add to Liked Songs"}
            </DropdownMenuItem>

            <DropdownMenuSub>
              <DropdownMenuSubTrigger className="cursor-pointer gap-2 rounded-xl focus:bg-white/10 focus:text-white">
                <ListMusic className="size-4" />
                Add to playlist
              </DropdownMenuSubTrigger>

              <DropdownMenuSubContent className="w-60 rounded-xl border-white/10 bg-black/40 p-2 text-white backdrop-blur-xl">
                <div className="relative mb-2">
                  <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-white/40" />

                  <Input
                    value={playlistSearch}
                    onChange={(event) => setPlaylistSearch(event.target.value)}
                    onKeyDown={(event) => event.stopPropagation()}
                    placeholder="Search playlists"
                    className="h-9 rounded-xl border-white/10 bg-white/5 pl-8 text-sm text-white placeholder:text-white/40 focus-visible:ring-0"
                  />
                </div>

                <div className="max-h-52 overflow-y-auto">
                  {filteredPlaylists.length > 0 ? (
                    filteredPlaylists.map((playlist) => (
                      <DropdownMenuItem
                        key={playlist.id}
                        onSelect={() => handleAddToPlaylist(playlist.id)}
                        className="cursor-pointer gap-2 rounded-xl focus:bg-white/10 focus:text-white"
                      >
                        <PlaylistCover
                          playlistId={playlist.id}
                          className="rounded-sm"
                          size={35}
                          tracks={playlist.tracks}
                        />
                        <span className="truncate">{playlist.name}</span>
                      </DropdownMenuItem>
                    ))
                  ) : (
                    <p className="px-2 py-4 text-center text-xs text-white/40">
                      No playlists found
                    </p>
                  )}
                </div>
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {isPlaylist && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title={isSaved ? "Playlist saved" : "Save playlist"}
          disabled={isSaved || savingPlaylist}
          onClick={() => void handleSavePlaylist()}
          className="!size-8 shrink-0 rounded-full p-0 text-white/50 transition-all hover:scale-110 hover:bg-white/10 hover:text-white"
        >
          {savingPlaylist ? (
            <Loader2 className="size-[19px] animate-spin" />
          ) : isSaved ? (
            <Check className="size-[19px]" />
          ) : (
            <PlusCircle className="size-[19px]" />
          )}
        </Button>
      )}
    </motion.div>
  );
}
