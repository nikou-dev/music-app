import { useState } from "react";

import { motion } from "motion/react";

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
} from "lucide-react";

import { usePlayback } from "@/contexts/playbackContext";
import { useContent } from "@/contexts/contentProvider";

import { PlaylistCover } from "../playlistCover";

interface SearchResultType {
  added: boolean;
  track: SpotifyTrack;
  onAdd?: (track: SpotifyTrack) => void;
}

export function SearchResult({ added, track, onAdd }: SearchResultType) {
  const {
    addTrackToPlaylist,
    playlists,
    setOpenAlbumId,
    setOpenArtistId,
    setCurrentPage,
  } = useContent();
  const { spotify, track: playingTrack, setPlayingPlaylistId } = usePlayback();

  const [playCooldown, setPlayCooldown] = useState(false);
  const [playlistSearch, setPlaylistSearch] = useState("");

  const filteredPlaylists = playlists.filter((playlist) =>
    playlist.name.toLowerCase().includes(playlistSearch.toLowerCase()),
  );

  const paused = spotify.state?.paused ?? true;
  const isCurrentTrack = playingTrack?.id === track.id;

  const handlePlay = async () => {
    if (playCooldown || !spotify.isReady) return;

    if (isCurrentTrack) {
      try {
        if (paused) {
          await spotify.resume();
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
    } catch (error) {
      console.error("Failed to play track:", error);
    } finally {
      setTimeout(() => {
        setPlayCooldown(false);
      }, 1000);
    }
  };

  const handleAddToPlaylist = (playlistId: string) => {
    const success = addTrackToPlaylist(playlistId, track);

    if (!success) {
      console.error("Failed to add track to playlist.");
    }
  };

  return (
    <motion.div
      whileHover={{
        backgroundColor: "rgba(255,255,255,0.07)",
      }}
      transition={{ duration: 0.15 }}
      className="group flex min-h-[64px] items-center gap-3 rounded-xl px-2 py-2"
    >
      <div className="relative">
        <img
          src={track.cover || undefined}
          alt=""
          className="size-12 shrink-0 rounded-sm bg-white/10 object-cover"
        />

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
      </div>

      <div className="min-w-0 flex-1">
        <p
          className="cursor-pointer truncate text-sm font-medium text-white hover:underline"
          onClick={() => {
            if (track.albumId) {
              setOpenAlbumId(track.albumId);
              setCurrentPage("album");
            } else {
              setOpenArtistId(track.artist);
              setCurrentPage("artist");
            }
          }}
        >
          {track.title}
        </p>

        <p
          className="cursor-pointer truncate text-sm text-white/60 hover:underline"
          onClick={() => {
            setOpenArtistId(track.artist);
            setCurrentPage("artist");
          }}
        >
          Song · {track.artist}
        </p>
      </div>

      <DropdownMenu
        onOpenChange={(open) => {
          if (!open) {
            setPlaylistSearch("");
          }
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
            <Heart className="size-4" fill={added ? "currentColor" : "none"} />
            {added ? "Remove from Liked Songs" : "Add to Liked Songs"}
          </DropdownMenuItem>

          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="cursor-pointer gap-2 rounded-xl focus:bg-white/10 focus:text-white">
              <ListMusic className="size-4" />
              Add to playlist
            </DropdownMenuSubTrigger>

            <DropdownMenuSubContent className="w-60 rounded-xl border-white/10 bg-black/40 backdrop-blur-xl p-2 text-white">
              <div className="relative mb-2">
                <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-white/40" />

                <Input
                  value={playlistSearch}
                  onChange={(event) => setPlaylistSearch(event.target.value)}
                  onKeyDown={(event) => event.stopPropagation()}
                  placeholder="Search playlists"
                  className="h-9 border-white/10 bg-white/5 pl-8 text-sm text-white placeholder:text-white/40 focus-visible:ring-0 rounded-xl"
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
    </motion.div>
  );
}
