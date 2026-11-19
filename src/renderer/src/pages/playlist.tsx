import { useMemo, useState } from "react";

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
  Play,
  Pause,
  MoreHorizontal,
  Search,
  X,
  Check,
  ChevronDown,
  Clock3,
  ListMusic,
} from "lucide-react";

import "@/assets/css/playlist.css";

type SortOption =
  | "custom"
  | "artist"
  | "name"
  | "album"
  | "dateAdded"
  | "releaseDate"
  | "length";

type Track = {
  id: string;
  title: string;
  artist: string;
  album: string;
  cover: string;
  dateAdded: string;
  releaseDate: string;
  duration: number;
};

const initialTracks: Track[] = [
  {
    id: "1",
    title: "20 Min",
    artist: "Lil Uzi Vert",
    album: "Luv Is Rage 2 (Deluxe)",
    cover: "https://picsum.photos/seed/luv-is-rage/300",
    dateAdded: "2026-05-09",
    releaseDate: "2017-08-25",
    duration: 221,
  },
  {
    id: "2",
    title: "Ransom (with Juice WRLD) - Remix",
    artist: "Lil Tecca, Juice WRLD",
    album: "We Love You Tecca",
    cover: "https://picsum.photos/seed/tecca/300",
    dateAdded: "2026-05-09",
    releaseDate: "2019-08-30",
    duration: 171,
  },
  {
    id: "3",
    title: "Swimming Pools (Drank)",
    artist: "Kendrick Lamar",
    album: "good kid, m.A.A.d city",
    cover: "https://picsum.photos/seed/kendrick/300",
    dateAdded: "2026-05-08",
    releaseDate: "2012-07-31",
    duration: 248,
  },
  {
    id: "4",
    title: "Money Trees",
    artist: "Kendrick Lamar, Jay Rock",
    album: "good kid, m.A.A.d city",
    cover: "https://picsum.photos/seed/moneytrees/300",
    dateAdded: "2026-05-07",
    releaseDate: "2012-10-22",
    duration: 387,
  },
  {
    id: "5",
    title: "Like That",
    artist: "Future, Metro Boomin, Kendrick Lamar",
    album: "WE DON'T TRUST YOU",
    cover: "https://picsum.photos/seed/likethat/300",
    dateAdded: "2026-05-06",
    releaseDate: "2024-03-22",
    duration: 268,
  },
  {
    id: "6",
    title: "Fuck Love",
    artist: "XXXTENTACION, Trippie Redd",
    album: "17",
    cover: "https://picsum.photos/seed/17album/300",
    dateAdded: "2026-05-05",
    releaseDate: "2017-08-25",
    duration: 147,
  },
  {
    id: "7",
    title: "SAD!",
    artist: "XXXTENTACION",
    album: "?",
    cover: "https://picsum.photos/seed/questionalbum/300",
    dateAdded: "2026-05-04",
    releaseDate: "2018-03-02",
    duration: 167,
  },
  {
    id: "8",
    title: "God's Plan",
    artist: "Drake",
    album: "Scorpion",
    cover: "https://picsum.photos/seed/scorpion/300",
    dateAdded: "2026-05-03",
    releaseDate: "2018-01-19",
    duration: 198,
  },
  {
    id: "9",
    title: "Gassed Up",
    artist: "Nebü Kiniza",
    album: "Gassed Up",
    cover: "https://picsum.photos/seed/gassedup/300",
    dateAdded: "2026-05-02",
    releaseDate: "2017-06-16",
    duration: 194,
  },
  {
    id: "10",
    title: "Look At Me!",
    artist: "XXXTENTACION",
    album: "Look At Me!",
    cover: "https://picsum.photos/seed/lookatme/300",
    dateAdded: "2026-05-01",
    releaseDate: "2015-12-30",
    duration: 126,
  },
  {
    id: "11",
    title: "Jocelyn Flores",
    artist: "XXXTENTACION",
    album: "17",
    cover: "https://picsum.photos/seed/jocelyn/300",
    dateAdded: "2026-04-30",
    releaseDate: "2017-10-31",
    duration: 119,
  },
  {
    id: "12",
    title: "Revenge",
    artist: "XXXTENTACION",
    album: "17",
    cover: "https://picsum.photos/seed/revenge/300",
    dateAdded: "2026-04-29",
    releaseDate: "2017-05-18",
    duration: 120,
  },
  {
    id: "13",
    title: "Hope",
    artist: "XXXTENTACION",
    album: "?",
    cover: "https://picsum.photos/seed/hope/300",
    dateAdded: "2026-04-28",
    releaseDate: "2018-03-16",
    duration: 111,
  },
];

const sortLabels: Record<SortOption, string> = {
  custom: "Custom order",
  artist: "Artist",
  name: "Name",
  album: "Album",
  dateAdded: "Date added",
  releaseDate: "Release date",
  length: "Length",
};

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
}

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function PlaylistPage() {
  const [tracks] = useState(initialTracks);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("custom");
  const [ascending, setAscending] = useState(true);
  const [playingTrack, setPlayingTrack] = useState<string | null>(null);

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
          comparison = a.dateAdded.localeCompare(b.dateAdded);
          break;
        case "releaseDate":
          comparison = a.releaseDate.localeCompare(b.releaseDate);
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

  const totalDurationText = `${Math.floor(totalDuration / 3600)} hr ${Math.floor(
    (totalDuration % 3600) / 60,
  )} min`;

  const togglePlay = (trackId?: string) => {
    if (!trackId) {
      setPlayingTrack(playingTrack ? null : (tracks[0]?.id ?? null));
      return;
    }

    setPlayingTrack((current) => (current === trackId ? null : trackId));
  };

  const coverImages = tracks.slice(0, 4);

  return (
    <div className="relative flex min-h-full flex-col overflow-visible text-white">
      {/* Playlist header */}
      <section className="relative shrink-0 overflow-hidden">
        {/* Blurred artwork background */}
        <div
          className="absolute inset-0 scale-110 bg-cover bg-center opacity-35 blur-3xl"
          style={{
            backgroundImage: `url(${coverImages[0]?.cover})`,
          }}
        />

        <div className="absolute inset-0 bg-black/15" />

        <div className="relative flex min-h-[220px] items-end gap-4 px-6 pb-5 pt-10">
          <div className="grid size-[150px] shrink-0 grid-cols-2 grid-rows-2 overflow-hidden rounded-xl shadow-2xl">
            {coverImages.map((track) => (
              <img
                key={track.id}
                src={track.cover}
                alt={track.album}
                className="size-full object-cover"
              />
            ))}
          </div>

          <div className="flex min-w-0 flex-col justify-end gap-2 pb-1">
            <span className="text-xs font-medium text-white/75">
              Private Playlist
            </span>

            <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
              My Playlist
            </h1>

            <div className="flex items-center gap-2 text-xs text-white/70">
              <span
                className="font-semibold text-white hover:underline cursor-pointer"
                onClick={() => console.log("open own profile page")}
              >
                account_name
              </span>
              <span>•</span>
              <span>{tracks.length} songs</span>
              <span>•</span>
              <span>{totalDurationText}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Playlist actions */}
      <div className="flex shrink-0 items-center justify-between px-5 py-4">
        <div className="flex items-center justify-between w-full gap-3">
          <Button
            size="icon"
            className="size-10 rounded-xl bg-[#fa9fa2] text-black hover:bg-[#ffb1b3]"
            onClick={() => togglePlay()}
            aria-label={playingTrack ? "Pause playlist" : "Play playlist"}
          >
            {playingTrack ? (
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
                className="size-9 text-white/70 hover:bg-white/10 hover:text-white rounded-xl"
                aria-label="Playlist options"
              >
                <MoreHorizontal className="size-5" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="start"
              className="w-52 rounded-xl border border-white/10 bg-[#181818]/95 p-1 text-white shadow-xl backdrop-blur-xl"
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
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Song list toolbar */}
      <div className="flex shrink-0 items-center justify-between gap-3 px-5 pb-3">
        {/* Search - always stays on the left */}
        <div className="flex min-w-0 flex-1 items-center">
          {searchOpen ? (
            <div className="flex w-full max-w-xs items-center gap-2">
              <Search className="size-4 shrink-0 text-white/50" />

              <Input
                autoFocus
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search songs or artists"
                className="h-8 border-white/10 bg-white/[0.06] text-sm placeholder:text-white/40 focus-visible:ring-white/20 rounded-xl"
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

        {/* Sorting - always stays on the right */}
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
              className="w-48 rounded-xl border border-white/10 bg-[#181818]/95 p-1 text-white shadow-xl backdrop-blur-xl"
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
                    <Check className="size-4 text-[#fa9fa2]" />
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Track list */}
      <div className="pb-6">
        {/* Column headings */}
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

        {/* Track rows */}
        {filteredTracks.map((track, index) => {
          const isPlaying = playingTrack === track.id;

          return (
            <div
              key={track.id}
              className="playlist-track-grid group items-center gap-3 rounded-md px-3 py-2 transition-colors hover:bg-white/[0.08]"
            >
              <button
                className="flex items-center justify-center text-xs text-white/50"
                onClick={() => togglePlay(track.id)}
                aria-label={isPlaying ? "Pause track" : "Play track"}
              >
                <span className={isPlaying ? "hidden" : "group-hover:hidden"}>
                  {index + 1}
                </span>

                <span
                  className={isPlaying ? "block" : "hidden group-hover:block"}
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
                    onClick={() => togglePlay(track.id)}
                    className={`block max-w-full truncate text-left text-xs font-medium transition-colors hover:underline ${
                      isPlaying ? "text-[#fa9fa2]" : "text-white/90"
                    }`}
                  >
                    {track.title}
                  </button>

                  <span className="block truncate text-[11px] text-white/50">
                    {track.artist}
                  </span>
                </div>
              </div>

              <span
                id="trackListAlbum"
                className="min-w-0 truncate text-xs text-white/65"
              >
                {track.album}
              </span>

              <span
                id="trackListDateAdded"
                className="min-w-0 truncate text-xs text-white/50"
              >
                {formatDate(track.dateAdded)}
              </span>

              <div className="flex items-center justify-end gap-2">
                <span className="text-xs tabular-nums text-white/55">
                  {formatDuration(track.duration)}
                </span>
              </div>
            </div>
          );
        })}

        {filteredTracks.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Search className="mb-3 size-7 text-white/30" />

            <p className="text-sm font-medium text-white/75">No songs found</p>

            <p className="mt-1 text-xs text-white/40">
              Try another song title or artist.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
