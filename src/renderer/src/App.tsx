import { useEffect, useState } from "react";

import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";

import { Header } from "@/components/main/header";
import { PlayerFooter } from "@/components/main/playerFooter";
import { PlaybackSidebar } from "@/components/main/playbackSidebar";
import { LibrarySidebar } from "@/components/main/librarySidebar";
import { AnimatedBackground } from "./components/main/animated-background";

import { PlaybackProvider, usePlayback } from "@/contexts/playback-context";

import { HomePage } from "./pages/home";

function AppContent(): JSX.Element {
  const { track } = usePlayback();

  const [loggedIn, setLoggedIn] = useState(false);
  const [profile, setProfile] = useState<SpotifyUser | null>(null);

  useEffect(() => {
    document.title = "Music App";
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
            <HomePage />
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
    <PlaybackProvider>
      <AppContent />
    </PlaybackProvider>
  );
}

export default App;
