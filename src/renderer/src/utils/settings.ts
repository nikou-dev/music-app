export interface AppSettings {
  nextSongCard: {
    enabled: boolean;
  };
  crossfadeDuration: number;
}

export const DEFAULT_SETTINGS: AppSettings = {
  nextSongCard: {
    enabled: true,
  },
  crossfadeDuration: 0,
};

const SETTINGS_KEY = "app-settings";

export function getSettings(): AppSettings {
  try {
    const stored = localStorage.getItem(SETTINGS_KEY);

    if (!stored) {
      return DEFAULT_SETTINGS;
    }

    const parsed: Partial<AppSettings> = JSON.parse(stored);

    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      nextSongCard: {
        ...DEFAULT_SETTINGS.nextSongCard,
        ...parsed.nextSongCard,
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function resetStoredSettings(): void {
  localStorage.removeItem(SETTINGS_KEY);
}
