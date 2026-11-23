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

function AppContent(): JSX.Element {
  const { track } = usePlayback();
  const { currentPage, recentlyPlayed } = useContent();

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
                <HomePage recents={recentlyPlayed} />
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
