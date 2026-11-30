"use client";

import { useState, useSyncExternalStore } from "react";
import { AccentPicker } from "@/components/theme/accent-picker";
import { useTheme, type ThemePreference } from "@/components/theme/theme-provider";
import { feedbackEnabled, setFeedbackEnabled, subscribeFeedback } from "@/lib/interaction-feedback";
import { useHomePreferences, DEFAULT_HOME_PREFERENCES } from "./use-home-preferences";

export type HomePreferences = {
  showGameLibrary: boolean;
  showLeaderboardPreview: boolean;
  showHowItWorks: boolean;
};

export function ProfilePreferences() {
  const [preferences, onChange] = useHomePreferences();
  const { preference, resolvedTheme, setPreference, setAccent } = useTheme();
  const [feedback, setFeedback] = useState<string | null>(null);
  const enabled = useSyncExternalStore(subscribeFeedback, feedbackEnabled, () => false);

  const toggle = (key: keyof HomePreferences) => onChange({ ...preferences, [key]: !preferences[key] });
  function resetInterface() {
    onChange(DEFAULT_HOME_PREFERENCES);
    setPreference("light");
    setAccent("blue");
    setFeedbackEnabled(false);
    setFeedback("Interface settings reset.");
  }

  return (
    <section className="qd-profile-preferences" aria-label="Settings">
          <div className="settings-popover-head">
            <strong>Appearance and preferences</strong>
            <span>Appearance and home screen.</span>
          </div>
          {feedback && <p className="settings-feedback" role="status">{feedback}</p>}
          <div className="settings-section-label">Home screen</div>
          <PreferenceToggle
            label="Show game library"
            help="Expand the game library on the home screen."
            checked={preferences.showGameLibrary}
            onChange={() => toggle("showGameLibrary")}
          />
          <PreferenceToggle
            label="Leaderboard preview"
            help="Show the top players below Quick Play."
            checked={preferences.showLeaderboardPreview}
            onChange={() => toggle("showLeaderboardPreview")}
          />
          <PreferenceToggle
            label="How it works"
            help="Show how matches work."
            checked={preferences.showHowItWorks}
            onChange={() => toggle("showHowItWorks")}
          />
          <div className="theme-picker">
            <div>
              <strong>Theme</strong>
              <small>
                {preference === "system"
                  ? `Following system · ${resolvedTheme}`
                  : `${preference[0].toUpperCase()}${preference.slice(1)} appearance`}
              </small>
            </div>
            <div className="theme-options" aria-label="Theme" role="group">
              {(["light", "dark", "system"] as ThemePreference[]).map((theme) => (
                <button
                  type="button"
                  key={theme}
                  aria-pressed={preference === theme}
                  onClick={() => setPreference(theme)}
                >
                  {theme === "system" ? "Auto" : `${theme[0].toUpperCase()}${theme.slice(1)}`}
                </button>
              ))}
            </div>
          </div>
          <AccentPicker />
          <PreferenceToggle label="Interaction feedback" help="Optional soft sound and vibration for successful social actions. Never during games." checked={enabled} onChange={()=>setFeedbackEnabled(!enabled)} />
          <button type="button" className="settings-reset" onClick={resetInterface}>
            Reset interface
          </button>
        </section>
  );
}

function PreferenceToggle({
  label,
  help,
  checked,
  onChange,
}: {
  label: string;
  help: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      className="preference-toggle"
      aria-pressed={checked}
      onClick={onChange}
    >
      <span>
        <strong>{label}</strong>
        <small>{help}</small>
      </span>
      <i aria-hidden="true" data-checked={checked} />
    </button>
  );
}
