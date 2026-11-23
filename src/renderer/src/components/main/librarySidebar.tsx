import { useEffect, useMemo, useState } from "react";

import { cn } from "@/lib/utils";

import { AnimatePresence, motion, stagger } from "motion/react";

import {
  Plus,
  Search,
  List,
  Pin,
  PinOff,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";

import LikedSongsCover from "./likedSongsCover";

import { useContent } from "@/contexts/contentProvider";

import type { Track } from "@/contexts/playbackContext";
import type { SavedAlbum } from "@/contexts/contentProvider";

import { PlaylistCover } from "./playlistCover";

type BaseLibraryItem = {
  id: string;
  name: string;
  icon: string;
  pinned: boolean;
  order?: number;
};

type ArtistLibraryItem = BaseLibraryItem & {
  type: "artist";
};

type PlaylistLibraryItem = BaseLibraryItem & {
  type: "playlist";
  creator: string;
  tracks: Track[];
};

type AlbumLibraryItem = BaseLibraryItem & {
  type: "album";
  artist: string;
  cover: string;
  tracks: Track[];
  releaseDate: string;
};

type LibraryItem = ArtistLibraryItem | PlaylistLibraryItem | AlbumLibraryItem;

type Filter = "all" | "playlist" | "artist" | "album" | "downloaded";

const baseItems: LibraryItem[] = [
  {
    id: "liked-songs",
    type: "playlist",
    name: "Liked Songs",
    icon: "",
    creator: "You",
    pinned: true,
    order: 1,
    tracks: [],
  },
];

const animation = "duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]";

const collapseSection = cn(
  "grid shrink-0 overflow-hidden",
  "transition-[grid-template-rows,opacity,margin]",
  animation,
);

export function LibrarySidebar() {
  const {
    setOpenPlaylistId,
    setOpenAlbumId,
    createPlaylist,
    playlists,
    savedAlbums,
    setCurrentPage,
  } = useContent();

  const [sidebarOpen, setSidebarOpen] = useState(() => {
    const saved = localStorage.getItem("library-sidebar-open");

    return saved !== null ? saved === "true" : true;
  });

  const [items, setItems] = useState<LibraryItem[]>(baseItems);

  const [filter, setFilter] = useState<Filter>("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    localStorage.setItem("library-sidebar-open", String(sidebarOpen));
  }, [sidebarOpen]);

  useEffect(() => {
    setItems((current) => {
      const existingItems = new Map<string, LibraryItem>(
        current.map((item) => [item.id, item]),
      );

      const playlistItems: PlaylistLibraryItem[] = playlists.map((playlist) => {
        const existing = existingItems.get(playlist.id);

        return {
          id: playlist.id,
          type: "playlist",
          name: playlist.name,
          icon: "",
          creator: playlist.creatorId
            ? (playlist.creatorName ?? "Unknown")
            : "You",
          pinned: existing?.pinned ?? false,
          order: existing?.order,
          tracks: playlist.tracks,
        };
      });

      const albumItems: AlbumLibraryItem[] = savedAlbums.map((album) => {
        const existing = existingItems.get(album.id);

        return {
          id: album.id,
          type: "album",
          name: album.name,
          artist: album.artist,
          icon: album.cover,
          cover: album.cover,
          tracks: album.tracks,
          releaseDate: album.releaseDate,
          pinned: existing?.pinned ?? false,
          order: existing?.order,
        };
      });

      return [
        baseItems[0],
        ...playlistItems,
        ...albumItems,
        ...current.filter(
          (item): item is ArtistLibraryItem => item.type === "artist",
        ),
      ];
    });
  }, [playlists, savedAlbums]);

  const filteredItems = useMemo(() => {
    return items
      .filter((item) => {
        const matchesSearch = item.name
          .toLowerCase()
          .includes(search.toLowerCase());

        const matchesFilter =
          filter === "all" ||
          (filter === "playlist" && item.type === "playlist") ||
          (filter === "artist" && item.type === "artist") ||
          (filter === "album" && item.type === "album");

        return matchesSearch && matchesFilter;
      })
      .sort((a, b) => {
        if (a.id === "liked-songs") return -1;
        if (b.id === "liked-songs") return 1;

        if (a.pinned !== b.pinned) {
          return Number(b.pinned) - Number(a.pinned);
        }

        if (a.pinned && b.pinned) {
          return (a.order ?? Infinity) - (b.order ?? Infinity);
        }

        return a.name.localeCompare(b.name, undefined, {
          sensitivity: "base",
        });
      });
  }, [items, filter, search]);

  const togglePin = (itemId: string) => {
    setItems((current) => {
      const target = current.find((item) => item.id === itemId);

      if (!target) return current;

      if (target.pinned) {
        return current.map((item) =>
          item.id === itemId
            ? { ...item, pinned: false, order: undefined }
            : item,
        );
      }

      const pinnedItems = current
        .filter((item) => item.pinned)
        .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity));

      return current.map((item) => {
        if (item.id === itemId) {
          return { ...item, pinned: true, order: 0 };
        }

        if (item.pinned) {
          return {
            ...item,
            order: pinnedItems.indexOf(item) + 1,
          };
        }

        return item;
      });
    });
  };

  const handleCreatePlaylist = () => {
    const success = createPlaylist(`My Playlist ${playlists.length}`);

    if (!success) {
      toast("Something went wrong while creating playlist.");
    }
  };

  const filters = [
    { label: "Playlists", value: "playlist" as const },
    { label: "Albums", value: "album" as const },
    { label: "Artists", value: "artist" as const },
  ];

  return (
    <aside
      className={cn(
        "flex h-full shrink-0 flex-col overflow-hidden",
        "border-r border-white/[0.2]",
        "bg-black/15",
        "text-[#e8dfe0]",
        "transition-[width,min-width,max-width,padding]",
        animation,
        sidebarOpen
          ? "w-[320px] min-w-[260px] max-w-[380px] p-4"
          : "w-[76px] min-w-[76px] max-w-[76px] p-2",
      )}
    >
      {/* Header */}
      <div
        className={cn(
          "flex h-9 shrink-0 items-center",
          "transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          sidebarOpen ? "mb-4 justify-between" : "mb-2 justify-center mt-4",
        )}
      >
        {/* Library title */}
        <div
          className={cn(
            "grid min-w-0 overflow-hidden",
            "transition-[grid-template-columns]",
            animation,
            sidebarOpen
              ? "flex-1 grid-cols-[1fr]"
              : "w-0 grid-cols-[0fr] pointer-events-none",
          )}
        >
          <div
            className={cn(
              "min-w-0 overflow-hidden whitespace-nowrap",
              "transition-[opacity,transform] duration-300 ease-in-out",
              sidebarOpen
                ? "translate-x-0 opacity-100 delay-100"
                : "-translate-x-1 opacity-0 delay-0",
            )}
          >
            <h2 className="text-base font-bold tracking-tight">Your Library</h2>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {/* Create button */}
          <div
            className={cn(
              "grid overflow-hidden",
              "transition-[grid-template-columns,margin]",
              animation,
              sidebarOpen
                ? "mr-0 grid-cols-[1fr]"
                : "pointer-events-none mr-[-4px] grid-cols-[0fr]",
            )}
          >
            <div
              className={cn(
                "min-w-0 overflow-hidden",
                "transition-[opacity,transform] duration-300 ease-in-out",
                sidebarOpen
                  ? "translate-x-0 opacity-100 delay-100"
                  : "translate-x-1 opacity-0 delay-0",
              )}
            >
              <Button
                variant="ghost"
                size="sm"
                onClick={handleCreatePlaylist}
                tabIndex={sidebarOpen ? 0 : -1}
                className="h-9 gap-2 whitespace-nowrap rounded-full bg-black/15 px-3 text-white hover:bg-white/10 hover:text-white"
              >
                <Plus size={18} />
                Create
              </Button>
            </div>
          </div>

          {/* Sidebar toggle */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen((open) => !open)}
            className={cn(
              "transition-all duration-500 shrink-0 rounded-xl p-0 text-white/70 hover:bg-white/10 hover:text-white",
              sidebarOpen ? "size-9" : "size-12 mb-4",
            )}
          >
            {sidebarOpen ? (
              <PanelLeftClose size={16} />
            ) : (
              <PanelLeftOpen size={16} />
            )}
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div
        className={cn(
          collapseSection,
          sidebarOpen
            ? "mb-4 grid-rows-[1fr] opacity-100"
            : "pointer-events-none mb-0 grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={cn(
              "flex gap-2 transition-opacity duration-300",
              sidebarOpen ? "opacity-100 delay-100" : "opacity-0 delay-0",
            )}
          >
            {filters.map((item) => (
              <Button
                key={item.value}
                variant="ghost"
                size="sm"
                tabIndex={sidebarOpen ? 0 : -1}
                onClick={() =>
                  setFilter((current) =>
                    current === item.value ? "all" : item.value,
                  )
                }
                className={cn(
                  "h-8 rounded-full px-3 text-xs font-medium",
                  filter === item.value
                    ? "bg-white text-[#30201c] hover:bg-white/90 hover:text-[#30201c]"
                    : "bg-white/[0.10] text-white hover:bg-white/[0.16] hover:text-white",
                )}
              >
                {item.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Search and sorting */}
      <div
        className={cn(
          collapseSection,
          sidebarOpen
            ? "mb-4 grid-rows-[1fr] opacity-100"
            : "pointer-events-none mb-0 grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={cn(
              "flex min-w-0 items-center gap-2",
              "transition-[opacity,transform] duration-300 ease-in-out",
              sidebarOpen
                ? "translate-y-0 opacity-100 delay-100"
                : "-translate-y-1 opacity-0 delay-0",
            )}
          >
            {searchOpen ? (
              <div className="flex min-w-0 flex-1 items-center gap-1">
                <div className="relative min-w-0 flex-1">
                  <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-white/50" />

                  <Input
                    autoFocus={sidebarOpen}
                    tabIndex={sidebarOpen ? 0 : -1}
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search library"
                    className="h-9 w-full rounded-xl border border-white/10 bg-black/20 pl-8 text-sm text-white shadow-none placeholder:text-white/40 focus-visible:border-white/10 focus-visible:ring-0"
                  />
                </div>

                <Button
                  variant="ghost"
                  size="icon"
                  tabIndex={sidebarOpen ? 0 : -1}
                  onClick={() => {
                    setSearch("");
                    setSearchOpen(false);
                  }}
                  className="size-9 shrink-0 rounded-xl text-white/60 hover:bg-white/10 hover:text-white"
                >
                  <X size={16} />
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                tabIndex={sidebarOpen ? 0 : -1}
                onClick={() => setSearchOpen(true)}
                className="size-9 shrink-0 rounded-xl text-white/70 hover:bg-white/10 hover:text-white"
              >
                <Search size={17} />
              </Button>
            )}

            <Button
              variant="ghost"
              size="sm"
              tabIndex={sidebarOpen ? 0 : -1}
              className="ml-auto h-9 shrink-0 gap-2 rounded-xl px-2 text-sm text-white/75 hover:bg-white/10 hover:text-white"
            >
              Recents
              <List size={17} />
            </Button>
          </div>
        </div>
      </div>

      {/* Library items */}
      <ScrollArea className="w-full min-w-0 flex-1 min-h-0">
        <motion.div
          className={cn(
            "flex flex-col",
            sidebarOpen ? "gap-2 pr-2" : "items-center gap-3",
          )}
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: {
              transition: {
                delayChildren: stagger(0.1, { startDelay: 0.1 }),
              },
            },
          }}
        >
          <AnimatePresence mode="popLayout">
            {filteredItems.map((item) => (
              <motion.div
                key={item.id}
                layout="position"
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
                  y: -6,
                  scale: 0.97,
                  filter: "blur(4px)",
                }}
                transition={{
                  duration: 0.5,
                  ease: [0.22, 1, 0.36, 1],
                  layout: {
                    duration: 0.5,
                    ease: [0.22, 1, 0.36, 1],
                  },
                }}
              >
                <ContextMenu>
                  <ContextMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        if (item.type === "playlist") {
                          setOpenPlaylistId(item.id);
                          setCurrentPage("playlist");
                        } else if (item.type === "album") {
                          setOpenAlbumId(item.id);
                          setCurrentPage("album");
                        }
                      }}
                      title={!sidebarOpen ? item.name : undefined}
                      className={cn(
                        "relative h-auto shrink-0 rounded-xl bg-transparent",
                        "transition-[background-color] duration-200",
                        !sidebarOpen && item.type === "artist"
                          ? "hover:bg-transparent"
                          : "hover:bg-white/[0.06]",
                        sidebarOpen
                          ? "w-full justify-start gap-3 p-1.5"
                          : "size-12 justify-center gap-0 p-0",
                      )}
                    >
                      {/* Cover */}
                      {item.type === "playlist" ? (
                        item.id === "liked-songs" ? (
                          <LikedSongsCover className="size-12 rounded-sm" />
                        ) : (
                          <PlaylistCover
                            playlistId={item.id}
                            className="rounded-sm"
                            size={50}
                            tracks={item.tracks}
                          />
                        )
                      ) : item.type === "album" ? (
                        <img
                          src={item.cover}
                          alt={item.name}
                          className="size-12 shrink-0 rounded-sm object-cover"
                        />
                      ) : (
                        <img
                          src={item.icon}
                          alt={item.name}
                          loading="eager"
                          referrerPolicy="no-referrer"
                          className="size-12 shrink-0 rounded-full object-cover"
                        />
                      )}

                      {/* Item details */}
                      <div
                        className={cn(
                          "grid min-w-0 flex-1 overflow-hidden",
                          "transition-[grid-template-columns] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                          sidebarOpen
                            ? "grid-cols-[1fr]"
                            : "grid-cols-[0fr] pointer-events-none delay-300",
                        )}
                      >
                        <div
                          className={cn(
                            "min-w-0 overflow-hidden whitespace-nowrap text-left",
                            "origin-left transition-[opacity,transform] duration-300 ease-in-out",
                            sidebarOpen
                              ? "translate-x-0 scale-100 opacity-100 delay-150"
                              : "-translate-x-1 scale-90 opacity-0 delay-0",
                          )}
                        >
                          <p className="truncate text-sm font-medium text-[#e8dfe0]">
                            {item.name}
                          </p>

                          <div className="mt-0.5 flex items-center gap-1 text-xs text-white/60">
                            {item.pinned && (
                              <Pin
                                size={12}
                                fill="#e8a3a0"
                                className="shrink-0 text-[#e8a3a0]"
                              />
                            )}

                            {item.type === "artist"
                              ? "Artist"
                              : item.type === "album"
                                ? `Album · ${item.artist}`
                                : `Playlist · ${item.creator}`}
                          </div>
                        </div>
                      </div>
                    </Button>
                  </ContextMenuTrigger>

                  <ContextMenuContent className="w-48 rounded-xl border-white/10 bg-black/20 backdrop-blur-xl text-white">
                    <ContextMenuItem
                      onSelect={() => togglePin(item.id)}
                      className="cursor-pointer rounded-xl gap-2 focus:bg-white/10 focus:text-white"
                    >
                      {item.pinned ? (
                        <>
                          <PinOff className="size-4" />
                          Unpin
                        </>
                      ) : (
                        <>
                          <Pin className="size-4" />
                          Pin
                        </>
                      )}
                    </ContextMenuItem>
                  </ContextMenuContent>
                </ContextMenu>
              </motion.div>
            ))}
          </AnimatePresence>

          {filteredItems.length === 0 && (
            <motion.p
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={cn(
                "py-10 text-center text-sm text-white/40",
                sidebarOpen ? "opacity-100" : "pointer-events-none opacity-0",
              )}
            >
              No results found
            </motion.p>
          )}
        </motion.div>
      </ScrollArea>
    </aside>
  );
}

export default LibrarySidebar;
