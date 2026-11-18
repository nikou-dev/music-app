import { useEffect, useState } from "react";

import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";

import { Header } from "@/components/main/header";
import { PlayerFooter } from "@/components/main/playerFooter";

import { PlaybackSidebar } from "@/components/main/playbackSidebar";
import { LibrarySidebar } from "@/components/main/librarySidebar";

import { PlaybackProvider } from "@/contexts/playback-context";

import { HomePage } from "./pages/home";

function App(): JSX.Element {
  const [loggedIn, setLoggedIn] = useState<boolean>(false);
  const [profile, setProfile] = useState<SpotifyUser | null>(null);

  // Set application title.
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

  // useEffect(() => {
  //   const getProfile = async () => {
  //     try {
  //       const profile = await window.electronAPI.spotify.getProfile();
  //       setProfile(profile);
  //     } catch (error) {
  //       console.error("Failed to get profile:", error);
  //       setProfile(null);
  //     }
  //   };

  //   void getProfile();
  // }, [loggedIn]);

  useEffect(() => {
    console.log(profile);
  }, [profile]);

  return (
    <PlaybackProvider>
      <TooltipProvider>
        <div className="h-screen w-full flex flex-col items-center justify-start">
          <Header
            loggedIn={loggedIn}
            setLoggedIn={setLoggedIn}
            profile={profile}
            setProfile={setProfile}
          />
          <div className="w-full h-full flex flex-row">
            <LibrarySidebar />
            <HomePage />
            <PlaybackSidebar />
          </div>
          <PlayerFooter />
        </div>
      </TooltipProvider>
      <Toaster theme="dark" />
    </PlaybackProvider>
  );
}

export default App;
