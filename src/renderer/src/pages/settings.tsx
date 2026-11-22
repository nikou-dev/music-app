import { useMemo, useState, useEffect } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

import { Search } from "lucide-react";

import { usePlayback } from "@/contexts/playbackContext";

interface SettingRowProps {
  title: string;
  description?: string;
  children: React.ReactNode;
}

function SettingRow({ title, description, children }: SettingRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-white">{title}</p>
        {description && (
          <p className="mt-1 text-xs text-white/45">{description}</p>
        )}
      </div>

      {children}
    </div>
  );
}

export default function SettingsPage() {
  const { settings, updateSettings, resetSettings } = usePlayback();

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("player");
  const [draftSettings, setDraftSettings] = useState(settings);
  const [originalSettings, setOriginalSettings] = useState(settings);

  useEffect(() => {
    setDraftSettings(settings);
    setOriginalSettings(settings);
  }, [settings]);

  const hasChanges = useMemo(
    () => JSON.stringify(draftSettings) !== JSON.stringify(originalSettings),
    [draftSettings, originalSettings],
  );

  const updateDraft = (path: string, value: unknown) => {
    setDraftSettings((previous) => {
      const updated = structuredClone(previous) as Record<string, any>;
      const keys = path.split(".");

      let current = updated;

      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
      }

      current[keys[keys.length - 1]] = value;

      return updated as typeof previous;
    });
  };

  const handleSave = () => {
    updateSettings(draftSettings);
    setOriginalSettings(draftSettings);
    toast("Settings updated!");
  };

  const handleCancel = () => {
    setDraftSettings(originalSettings);
  };

  const handleReset = () => {
    resetSettings();
    toast("Settings have been reset!");
  };

  const tabs = useMemo(
    () => [
      {
        value: "player",
        title: "Player",
        description: "Customize your playback experience.",
        keywords: "player playback crossfade transition fade songs",
      },
      {
        value: "next-song-card",
        title: "Next Song Card",
        description: "Customize the next song notification.",
        keywords: "next song card enabled notification",
      },
      {
        value: "application",
        title: "Application",
        description: "Adjust application settings.",
        keywords: "reset settings app",
      },
    ],
    [],
  );

  const filteredTabs = tabs.filter((tab) => {
    const query = search.trim().toLowerCase();

    return (
      !query ||
      tab.title.toLowerCase().includes(query) ||
      tab.description.toLowerCase().includes(query) ||
      tab.keywords.includes(query)
    );
  });

  useEffect(() => {
    if (
      filteredTabs.length > 0 &&
      !filteredTabs.some((tab) => tab.value === activeTab)
    ) {
      setActiveTab(filteredTabs[0].value);
    }
  }, [filteredTabs, activeTab]);

  return (
    <div className="mx-auto flex w-full h-full max-w-4xl flex-col gap-8 bg-black/30 px-6 py-8 text-white">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>

        <p className="mt-2 text-sm text-white/45">
          Customize your application experience.
        </p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/40" />

        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search settings..."
          className="h-11 rounded-xl border-white/10 bg-white/[0.04] pl-10 text-sm text-white placeholder:text-white/40 focus-visible:ring-white/20"
        />
      </div>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="flex flex-col"
      >
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl border border-white/10 bg-white/[0.025] p-1 mb-4">
          {filteredTabs.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="shrink-0 rounded-xl px-4 py-2 text-white/50 data-[state=active]:bg-white/10 data-[state=active]:text-white"
            >
              {tab.title}
            </TabsTrigger>
          ))}
        </TabsList>

        {filteredTabs.map((tab) => (
          <TabsContent
            key={tab.value}
            value={tab.value}
            className="mt-0 flex flex-col gap-3"
          >
            <div>
              <h2 className="text-lg font-semibold">{tab.title}</h2>
              <p className="mt-1 text-xs text-white/45">{tab.description}</p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.025] px-4">
              {tab.value === "player" && (
                <SettingRow
                  title="Crossfade"
                  description="Gradually fade between songs."
                >
                  <div className="flex w-48 shrink-0 items-center gap-3">
                    <Slider
                      value={[draftSettings.crossfadeDuration]}
                      onValueChange={(value) =>
                        updateDraft("crossfadeDuration", value[0])
                      }
                      min={0}
                      max={10}
                      step={0.5}
                      className="flex-1 cursor-pointer"
                    />

                    <span className="w-10 text-right text-xs tabular-nums text-white/60">
                      {draftSettings.crossfadeDuration}s
                    </span>
                  </div>
                </SettingRow>
              )}

              {tab.value === "next-song-card" && (
                <SettingRow
                  title="Enabled"
                  description="Show a card when the next song starts playing."
                >
                  <Switch
                    checked={draftSettings.nextSongCard.enabled}
                    onCheckedChange={(value) =>
                      updateDraft("nextSongCard.enabled", value)
                    }
                  />
                </SettingRow>
              )}

              {tab.value === "application" && (
                <SettingRow
                  title="Reset Settings"
                  description="Reset all application settings to their defaults."
                >
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="outline"
                        className="rounded-xl border-red-400/20 bg-red-400/[0.08] text-red-300 hover:border-red-400/30 hover:bg-red-400/[0.15] hover:text-red-200"
                      >
                        Reset
                      </Button>
                    </AlertDialogTrigger>

                    <AlertDialogContent
                      className="border-white/20 bg-transparent text-white backdrop-blur-xl"
                      style={{ borderRadius: "1rem" }}
                    >
                      <AlertDialogHeader>
                        <AlertDialogTitle>Reset all settings?</AlertDialogTitle>
                        <AlertDialogDescription className="text-white/50">
                          This will restore all application settings to their
                          default values. This action cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>

                      <AlertDialogFooter>
                        <AlertDialogCancel className="rounded-xl border-white/10 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white">
                          Cancel
                        </AlertDialogCancel>

                        <AlertDialogAction
                          onClick={handleReset}
                          className="rounded-xl border-red-400/20 bg-red-400/[0.08] text-red-300 hover:border-red-400/30 hover:bg-red-400/[0.15] hover:text-red-200"
                        >
                          Reset settings
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </SettingRow>
              )}
            </div>
          </TabsContent>
        ))}

        {filteredTabs.length === 0 && (
          <p className="py-10 text-center text-sm text-white/40">
            No settings found.
          </p>
        )}
      </Tabs>

      {hasChanges && (
        <div className="sticky bottom-4 z-50 flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-black/20 px-5 py-4 shadow-2xl backdrop-blur-xl">
          <div className="min-w-0">
            <p className="text-sm font-medium text-white">
              You have unsaved changes
            </p>
            <p className="mt-1 text-xs text-white/45">
              Save your changes or discard them.
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancel}
              className="rounded-xl text-white/60 hover:bg-white/10 hover:text-white"
            >
              Cancel
            </Button>

            <Button size="sm" onClick={handleSave} className="rounded-xl">
              Save changes
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
