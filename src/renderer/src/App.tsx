import { useEffect } from "react";

import { TooltipProvider } from "@/components/ui/tooltip";

import { Header } from "@/components/main/header";
import { PlayerFooter } from "@/components/main/playerFooter";

import { PlaybackSidebar } from "@/components/main/playbackSidebar";
import { LibrarySidebar } from "@/components/main/librarySidebar";

import { PlaybackProvider } from "@/contexts/playback-context";

import { HomePage } from "./pages/home";
import { SidebarProvider } from "./components/ui/sidebar";

function App(): JSX.Element {
  // Set application title.
  useEffect(() => {
    document.title = "Music App";
  }, []);

  return (
    <PlaybackProvider>
      <SidebarProvider>
        <TooltipProvider>
          <div className="h-screen w-full flex flex-col items-center justify-start">
            <Header />
            <div className="w-full h-full flex flex-row">
              <LibrarySidebar />
              <HomePage />
              <PlaybackSidebar />
            </div>
            <PlayerFooter />
          </div>
        </TooltipProvider>
      </SidebarProvider>
    </PlaybackProvider>
  );
}

export default App;
