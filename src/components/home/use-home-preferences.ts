"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { HomePreferences } from "./settings-popover";

export const DEFAULT_HOME_PREFERENCES: HomePreferences = {
  showGameLibrary: false,
  showLeaderboardPreview: false,
  showHowItWorks: true,
};

const key = "quickduel:home-preferences";
const change = "quickduel:home-preferences-updated";
let fallback = JSON.stringify(DEFAULT_HOME_PREFERENCES);

function subscribe(callback: () => void) {
  const storage = (event: StorageEvent) => { if (event.key === key || event.key === null) callback(); };
  window.addEventListener("storage", storage);
  window.addEventListener(change, callback);
  return () => {
    window.removeEventListener("storage", storage);
    window.removeEventListener(change, callback);
  };
}

function snapshot() {
  try { return window.localStorage.getItem(key) ?? fallback; }
  catch { return fallback; }
}

function update(next: HomePreferences) {
  fallback = JSON.stringify(next);
  try { window.localStorage.setItem(key, fallback); } catch { /* In-memory preference remains available. */ }
  window.dispatchEvent(new Event(change));
}

export function useHomePreferences() {
  const stored = useSyncExternalStore(subscribe, snapshot, () => null);
  const preferences = useMemo(() => {
    if (!stored) return DEFAULT_HOME_PREFERENCES;
    try {
      const parsed = JSON.parse(stored);
      return {
        showGameLibrary: typeof parsed?.showGameLibrary === "boolean" ? parsed.showGameLibrary : DEFAULT_HOME_PREFERENCES.showGameLibrary,
        showLeaderboardPreview: typeof parsed?.showLeaderboardPreview === "boolean" ? parsed.showLeaderboardPreview : DEFAULT_HOME_PREFERENCES.showLeaderboardPreview,
        showHowItWorks: typeof parsed?.showHowItWorks === "boolean" ? parsed.showHowItWorks : DEFAULT_HOME_PREFERENCES.showHowItWorks,
      };
    } catch { return DEFAULT_HOME_PREFERENCES; }
  }, [stored]);
  return [preferences, update, stored !== null] as const;
}
