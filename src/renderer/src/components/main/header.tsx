import { useEffect, useRef, useState } from "react";

import {
  Music2,
  Home,
  Search,
  Compass,
  Settings,
  Minus,
  X,
  Minimize,
  Square,
  LogIn,
  LogOut,
  XIcon,
  UserRound,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

import { SearchResults } from "./searchResults";

interface AppHeaderProps {
  loggedIn: boolean;
  setLoggedIn: (x: boolean) => void;
  profile: SpotifyUser | null;
  setProfile: (x: SpotifyUser | null) => void;
  onHome?: () => void;
  onDiscover?: () => void;
  onSettings?: () => void;
}

export function Header({
  loggedIn,
  setLoggedIn,
  profile,
  setProfile,
  onHome,
  onDiscover,
  onSettings,
}: AppHeaderProps) {
  const [maximized, setMaximized] = useState<boolean>(false);

  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [search, setSearch] = useState<string>("");

  const [results, setResults] = useState<SpotifyTrack[]>([]);
  const [likedTracks, setLikedTracks] = useState<SpotifyTrack[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("liked_tracks") ?? "[]");
    } catch {
      return [];
    }
  });

  const addedTrackIds = likedTracks.map((track) => track.id);

  useEffect(() => {
    localStorage.setItem("liked_tracks", JSON.stringify(likedTracks));
  }, [likedTracks]);

  useEffect(() => {
    if (searchTimeout.current) {
      clearTimeout(searchTimeout.current);
    }

    if (!search.trim() || !loggedIn) {
      setResults([]);
      return;
    }

    searchTimeout.current = setTimeout(async () => {
      try {
        const tracks = await window.electronAPI.spotify.search(search);
        console.log("results:", tracks);
        setResults(tracks);
      } catch (error) {
        console.error("Spotify search failed:", error);
        setResults([]);
      }
    }, 500);

    return () => {
      if (searchTimeout.current) {
        clearTimeout(searchTimeout.current);
      }
    };
  }, [search, loggedIn]);

  const handleAddTrack = (track: SpotifyTrack) => {
    setLikedTracks((prev) => {
      const alreadyLiked = prev.some((item) => item.id === track.id);

      if (alreadyLiked) {
        return prev.filter((item) => item.id !== track.id);
      }

      return [...prev, track];
    });
  };

  return (
    <header className="relative flex h-[62px] w-full shrink-0 items-center justify-between border-b border-white/5 bg-[#120d0d] px-4 text-white [-webkit-app-region:drag]">
      {/* Left: Branding */}
      <div className="flex w-[25%] items-center gap-2 [-webkit-app-region:drag]">
        <div className="flex size-9 items-center justify-center rounded-xl bg-white/10">
          <Music2 className="size-5" />
        </div>

        <span className="text-sm font-semibold tracking-tight">Music App</span>
      </div>

      {/* Center: Navigation and search */}
      <div className="absolute left-1/2 flex -translate-x-1/2 items-center gap-2 w-[450px] [-webkit-app-region:drag]">
        {/* Home */}
        <Button
          variant="ghost"
          size="icon"
          className="size-10 shrink-0 rounded-xl bg-white/10 text-white hover:bg-white/15 [app-region:no-drag]"
          onClick={onHome}
        >
          <Home className="size-5" />
        </Button>

        {/* Search */}
        <div className="relative flex h-10 w-full items-center rounded-xl border border-white/10 bg-white/5 px-3 transition-colors hover:bg-white/10 focus-within:bg-white/10">
          <Search className="mr-3 size-5 shrink-0 text-white/60 [app-region:no-drag]" />

          <div className="relative min-w-0 flex-1">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="What do you want to play?"
              className="h-full w-full border-0 bg-transparent px-0 pr-8 text-sm shadow-none placeholder:text-white/50 focus-visible:ring-0 focus-visible:ring-offset-0 [app-region:no-drag]"
            />

            {search && search.length > 0 && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setSearch("");
                  setResults([]);
                }}
                className="absolute right-0 top-1/2 !size-7 shrink-0 -translate-y-1/2 rounded-full p-0 text-white/50 transition-colors hover:bg-white/10 hover:text-white [app-region:no-drag]"
                title="Clear search"
              >
                <XIcon className="size-[15px]" />
              </Button>
            )}
          </div>

          <div className="mx-3 h-6 w-px shrink-0 bg-white/20" />

          {/* Discover */}
          <Button
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 rounded-xl text-white/70 hover:bg-white/10 hover:text-white [app-region:no-drag]"
            onClick={onDiscover}
            title="Discover"
          >
            <Compass className="size-[21px]" />
          </Button>

          <SearchResults
            results={results}
            onAdd={handleAddTrack}
            addedTrackIds={addedTrackIds}
          />
        </div>
      </div>

      {/* Right: App controls */}
      <div className="flex w-[25%] items-center justify-end gap-2 [-webkit-app-region:drag]">
        {/* <Button
          variant="ghost"
          size="icon"
          className={`size-9 rounded-xl transition-colors [app-region:no-drag] ${
            loggedIn
              ? "text-[#1ed760] hover:bg-[#1ed760]/10 hover:text-[#1ed760]"
              : "text-white/60 hover:bg-white/10 hover:text-white"
          }`}
          onClick={async () => {
            if (!loggedIn) {
              try {
                await window.electronAPI.spotify.login();
                setLoggedIn(true);

                toast("Login Successful!");
              } catch (error) {
                console.error("Spotify login failed:", error);
                toast("Login Failed!");
              }
            } else {
              await window.electronAPI.spotify.logout();
              setLoggedIn(false);

              toast("Logged Out.");
            }
          }}
          title={loggedIn ? "Logout" : "Login"}
        >
          {loggedIn ? (
            <LogOut className="size-[17px]" />
          ) : (
            <LogIn className="size-[17px]" />
          )}
        </Button> */}
        <DropdownMenu>
          <DropdownMenuTrigger
            className="[-webkit-app-region:no-drag] flex size-9 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/5 p-0 text-white outline-none transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white/20"
            title="Profile"
          >
            {loggedIn && profile?.images?.[0]?.url ? (
              <img
                src={profile.images[0].url}
                alt={profile.display_name}
                className="size-full rounded-full object-cover"
              />
            ) : (
              <UserRound className="size-[19px]" />
            )}
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            sideOffset={8}
            className="w-56 rounded-xl border-white/10 bg-[#181818] text-white"
          >
            {loggedIn && profile && (
              <>
                <DropdownMenuLabel className="flex items-center gap-3 px-2 py-2 font-normal">
                  {profile.images?.[0]?.url ? (
                    <img
                      src={profile.images[0].url}
                      alt={profile.display_name}
                      className="size-9 rounded-full object-cover"
                    />
                  ) : (
                    <UserRound className="size-9 rounded-full bg-white/10 p-2" />
                  )}

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {profile.display_name}
                    </p>
                    <p className="text-xs text-white/50">Spotify account</p>
                  </div>
                </DropdownMenuLabel>

                <DropdownMenuSeparator className="bg-white/10" />
              </>
            )}

            <DropdownMenuItem className="cursor-pointer rounded-xl focus:bg-white/10 focus:text-white">
              <Settings className="mr-2 size-4" />
              Settings
            </DropdownMenuItem>

            <DropdownMenuItem
              className={`cursor-pointer rounded-xl ${
                loggedIn
                  ? "focus:bg-red-500/10 focus:text-red-400"
                  : "focus:bg-white/10 focus:text-white"
              }`}
              onSelect={async () => {
                if (!loggedIn) {
                  try {
                    await window.electronAPI.spotify.login();

                    const user = await window.electronAPI.spotify.getProfile();

                    setProfile(user);
                    setLoggedIn(true);

                    toast("Login Successful!");
                  } catch (error) {
                    console.error("Spotify login failed:", error);
                    toast("Login Failed!");
                  }
                } else {
                  try {
                    await window.electronAPI.spotify.logout();

                    setProfile(null);
                    setLoggedIn(false);

                    toast("Logged Out.");
                  } catch (error) {
                    console.error("Spotify logout failed:", error);
                    toast("Logout Failed!");
                  }
                }
              }}
            >
              {loggedIn ? (
                <>
                  <LogOut className="mr-2 size-4" />
                  Logout
                </>
              ) : (
                <>
                  <LogIn className="mr-2 size-4" />
                  Login with Spotify
                </>
              )}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="mx-1 h-6 w-px bg-white/10" />

        {/* Window controls */}
        <Button
          variant="ghost"
          size="icon"
          className="size-9 rounded-sm text-white/70 hover:bg-white/10 hover:text-white [app-region:no-drag]"
          onClick={async () => {
            await window.electronAPI.minimize();
          }}
          title="Minimize"
        >
          <Minus className="size-4" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="size-9 rounded-sm text-white/70 hover:bg-white/10 hover:text-white [app-region:no-drag]"
          onClick={async () => {
            const maximized = await window.electronAPI.maximize();
            setMaximized(maximized);
          }}
          title="Maximize"
        >
          {!maximized ? (
            <Square className="size-3.5" />
          ) : (
            <Minimize className="size-3.5" />
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="size-9 rounded-sm text-white/70 hover:bg-red-500 hover:text-white [app-region:no-drag]"
          onClick={async () => {
            await window.electronAPI.close();
          }}
          title="Close"
        >
          <X className="size-[17px]" />
        </Button>
      </div>
    </header>
  );
}
