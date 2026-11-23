import { useEffect, useState } from "react";

import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";

import { Header } from "@/components/main/header";
import { PlayerFooter } from "@/components/main/playerFooter";
import { PlaybackSidebar } from "@/components/main/playbackSidebar";
import { LibrarySidebar } from "@/components/main/librarySidebar";
import { AnimatedBackground } from "./components/main/animated-background";

import { PlaybackProvider, usePlayback } from "@/contexts/playbackContext";

import HomePage from "./pages/home";
import PlaylistPage from "./pages/playlist";
import SettingsPage from "./pages/settings";
import { LyricsPage } from "./pages/lyrics";
import { AlbumPage } from "./pages/album";

import { ContentProvider, useContent } from "./contexts/contentProvider";

import { PictureInPictureWindow } from "./components/main/pictureInPicture";
import { FullscreenPage } from "./components/main/fullscreen";
import { ArtistPage } from "./pages/artist";

const testRecents = [
  {
    id: "recent-1",
    name: "Post Malone",
    image: "https://i.scdn.co/image/ab6761610000e5ebe17c0aa1714a03d62b5ce4e0",
    type: "artist" as const,
    subtitle: "Artist",
  },
  {
    id: "recent-2",
    name: "Liked Songs",
    image: "https://misc.scdn.co/liked-songs/liked-songs-300.png",
    type: "playlist" as const,
    subtitle: "5 songs added",
  },
  {
    id: "recent-3",
    name: "Pirate Token",
    image: "https://i.scdn.co/image/ab67616d00001e02372ca255a143183cd85aa8a6",
    type: "song" as const,
    subtitle: "Album · yoilya",
  },
  {
    id: "recent-4",
    name: "Juice WRLD",
    image: "https://i.scdn.co/image/ab6761610000e5eb23a60030944f7853c21565ef",
    type: "artist" as const,
    subtitle: "Artist",
  },
  {
    id: "recent-5",
    name: "My Playlist",
    image: "https://i.scdn.co/image/ab67616d00001e02372ca255a143183cd85aa8a6",
    type: "playlist" as const,
    subtitle: "Playlist · N",
  },
  {
    id: "recent-6",
    name: "Lucid Dreams",
    image: "https://i.scdn.co/image/ab67616d0000b273c435ae51e1d314f3ecea02a0",
    type: "song" as const,
    subtitle: "Goodbye & Good Riddance · Juice WRLD",
  },
  {
    id: "recent-7",
    name: "Lil Uzi Vert",
    image: "https://i.scdn.co/image/ab6761610000e5eb23a60030944f7853c21565ef",
    type: "artist" as const,
    subtitle: "Artist",
  },
];

const testPlaylists = [
  {
    id: "playlist-1",
    name: "Legit Vibes",
    image: "https://i.scdn.co/image/ab67616d00001e02372ca255a143183cd85aa8a6",
    description: "Legit Vibes",
    creator: "N",
  },
  {
    id: "playlist-2",
    name: "radiohead",
    image: "https://i.scdn.co/image/ab67616d00001e02372ca255a143183cd85aa8a6",
    description: "By N",
    creator: "N",
  },
  {
    id: "playlist-3",
    name: "Phonk 24/7",
    image: "https://i.scdn.co/image/ab67616d00001e02372ca255a143183cd85aa8a6",
    description: '"The Perfect Place For Phonk"',
    creator: "N",
  },
  {
    id: "playlist-4",
    name: "Spotify Vibes",
    image: "https://i.scdn.co/image/ab67616d00001e02372ca255a143183cd85aa8a6",
    description: "Perfect music for gaming!",
    creator: "N",
  },
  {
    id: "playlist-5",
    name: "Late Night",
    image: "https://i.scdn.co/image/ab67616d0000b273c435ae51e1d314f3ecea02a0",
    description: "Music for late nights",
    creator: "N",
  },
];

function AppContent(): JSX.Element {
  const { track } = usePlayback();
  const { currentPage } = useContent();

  const [loggedIn, setLoggedIn] = useState(false);
  const [profile, setProfile] = useState<SpotifyUser | null>(null);

  useEffect(() => {
    document.title = "Music App";

    document.addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      const button = target.closest("button");

      if (button) {
        button.blur();
      }
    });
  }, []);

  useEffect(() => {
    const restoreSession = async () => {
      try {
        const isValid = await window.electronAPI.spotify.restoreSession();

        setLoggedIn(isValid);

        if (isValid) {
          const user = await window.electronAPI.spotify.getProfile();
          setProfile(user);
        } else {
          setProfile(null);
        }
      } catch (error) {
        console.error("Session restoration failed:", error);
        setLoggedIn(false);
        setProfile(null);
      }
    };

    void restoreSession();
  }, []);

  const isLyricsWindow =
    new URLSearchParams(window.location.search).get("window") === "lyrics";

  if (isLyricsWindow) {
    return (
      <div className="relative flex h-screen w-full flex-col items-center justify-start overflow-hidden">
        <AnimatedBackground
          imageSrc={
            track?.cover ??
            "https://i.scdn.co/image/ab67616d0000b273c435ae51e1d314f3ecea02a0"
          }
        />
        <PictureInPictureWindow />
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="relative flex h-screen w-full flex-col items-center justify-start overflow-hidden">
        <AnimatedBackground
          imageSrc={
            track?.cover ??
            "https://i.scdn.co/image/ab67616d0000b273c435ae51e1d314f3ecea02a0"
          }
        />

        <div className="relative z-10 flex h-full w-full flex-col">
          <Header
            loggedIn={loggedIn}
            setLoggedIn={setLoggedIn}
            profile={profile}
            setProfile={setProfile}
          />

          <div className="flex min-h-0 w-full flex-1 flex-row">
            <LibrarySidebar />
            <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-y-auto scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
              {currentPage === "home" ? (
                <HomePage
                  recents={testRecents}
                  playlists={testPlaylists}
                  onSelect={(item) => {
                    console.log("Selected home item:", item);
                  }}
                />
              ) : currentPage === "playlist" ? (
                <PlaylistPage />
              ) : currentPage === "settings" ? (
                <SettingsPage />
              ) : currentPage === "lyrics" ? (
                <LyricsPage />
              ) : currentPage === "fullscreen" ? (
                <FullscreenPage />
              ) : currentPage === "album" ? (
                <AlbumPage />
              ) : currentPage === "artist" ? (
                <ArtistPage />
              ) : null}
            </div>
            <PlaybackSidebar />
          </div>

          <PlayerFooter />
        </div>
      </div>

      <Toaster theme="dark" />
    </TooltipProvider>
  );
}

function App(): JSX.Element {
  return (
    <ContentProvider>
      <PlaybackProvider>
        <AppContent />
      </PlaybackProvider>
    </ContentProvider>
  );
}

export default App;
