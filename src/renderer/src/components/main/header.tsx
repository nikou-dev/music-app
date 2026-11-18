import { useState } from "react";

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
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface AppHeaderProps {
  search?: string;
  onSearchChange?: (value: string) => void;
  onHome?: () => void;
  onDiscover?: () => void;
  onSettings?: () => void;
}

export function Header({
  search = "",
  onSearchChange,
  onHome,
  onDiscover,
  onSettings,
}: AppHeaderProps) {
  const [maximized, setMaximized] = useState<boolean>(false);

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
        <div className="flex w-full h-10 items-center rounded-xl border border-white/10 bg-white/5 px-3 transition-colors hover:bg-white/10 focus-within:bg-white/10">
          <Search className="mr-3 size-5 shrink-0 text-white/60 [app-region:no-drag]" />

          <Input
            value={search}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="What do you want to play?"
            className="h-full border-0 bg-transparent px-0 text-sm shadow-none placeholder:text-white/50 focus-visible:ring-0 focus-visible:ring-offset-0 [app-region:no-drag]"
          />

          <div className="mx-3 h-6 w-px bg-white/20" />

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
        </div>
      </div>

      {/* Right: App controls */}
      <div className="flex w-[25%] items-center justify-end gap-2 [-webkit-app-region:drag]">
        <Button
          variant="ghost"
          size="icon"
          className="size-9 rounded-xl text-white/60 hover:bg-white/10 hover:text-white [app-region:no-drag]"
          onClick={onSettings}
          title="Settings"
        >
          <Settings className="size-[17px]" />
        </Button>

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
