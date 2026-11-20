import { useMemo, useState } from "react";

import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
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

  const updateNextSongCard = (enabled: boolean) => {
    updateSettings({
      ...settings,
      nextSongCard: {
        ...settings.nextSongCard,
        enabled,
      },
    });

    toast("Settings updated!");
  };

  const handleReset = () => {
    resetSettings();
    toast("Settings have been reset!");
  };

  const sections = useMemo(
    () => [
      {
        title: "Next Song Card",
        description: "Customize the next song notification.",
        keywords: "next song card enabled notification",
      },
    ],
    [],
  );

  const filteredSections = sections.filter((section) => {
    const query = search.trim().toLowerCase();

    return (
      !query ||
      section.title.toLowerCase().includes(query) ||
      section.description.toLowerCase().includes(query) ||
      section.keywords.includes(query)
    );
  });

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-6 py-8 text-white">
      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        </div>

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

      <div className="flex flex-col gap-8">
        {filteredSections.map((section) => (
          <section key={section.title} className="flex flex-col gap-3">
            <div>
              <h2 className="text-lg font-semibold">{section.title}</h2>
              <p className="mt-1 text-xs text-white/45">
                {section.description}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.025] px-4">
              {section.title === "Next Song Card" && (
                <SettingRow
                  title="Enabled"
                  description="Show a card when the next song starts playing."
                >
                  <Switch
                    checked={settings.nextSongCard.enabled}
                    onCheckedChange={updateNextSongCard}
                  />
                </SettingRow>
              )}
            </div>
          </section>
        ))}

        {filteredSections.length === 0 && (
          <p className="py-10 text-center text-sm text-white/40">
            No settings found.
          </p>
        )}
      </div>

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="text-lg font-semibold">Reset Settings</h2>
          <p className="mt-1 text-xs text-white/45">
            Restore all application settings to their default values.
          </p>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.025] px-4 py-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-white">Reset all settings</p>
            <p className="mt-1 text-xs text-white/45">
              This action cannot be undone.
            </p>
          </div>

          <Button
            variant="outline"
            className="rounded-xl border-red-400/20 bg-red-400/[0.08] text-red-300 hover:border-red-400/30 hover:bg-red-400/[0.15] hover:text-red-200"
            onClick={handleReset}
          >
            Reset
          </Button>
        </div>
      </section>
    </div>
  );
}
