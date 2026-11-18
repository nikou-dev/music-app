import { useEffect } from "react";

import { Header } from "./components/main/header";
import { PlayerFooter } from "./components/main/playerFooter";

import { PlaybackSidebar } from "./components/main/playbackSidebar";
import { Sidebar } from "./components/main/sidebar";

import { PlaybackProvider } from "@/contexts/playback-context";

export function MainView() {
  return (
    <div className="w-full h-full bg-yellow-500">
      <h2>Main view</h2>
    </div>
  );
}
function App(): JSX.Element {
  // Set application title.
  useEffect(() => {
    document.title = "Music App";
  }, []);

  return (
    <PlaybackProvider>
      <div className="h-screen w-full flex flex-col items-center justify-start">
        <Header />
        <div className="w-full h-full flex flex-row">
          <Sidebar />
          <MainView />
          <PlaybackSidebar />
        </div>
        <PlayerFooter />
      </div>
    </PlaybackProvider>
  );
}

export default App;
