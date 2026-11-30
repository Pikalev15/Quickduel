"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ContentSkeleton } from "@/components/ui/content-skeleton";
import { interactionFeedback } from "@/lib/interaction-feedback";
import { ProductHeader } from "@/components/ui/product-header";
import { AccentPicker } from "@/components/theme/accent-picker";
import { ANALYTICS_PREFERENCE_KEY, analyticsEnabled } from "@/lib/analytics";

type Cosmetic = {
  id: string;
  type: string;
  name: string;
  configuration: Record<string, unknown>;
  owned: boolean;
  equipped: boolean;
};

export function ProfileSettingsScreen() {
  const router = useRouter();
  const [cosmetics, setCosmetics] = useState<Cosmetic[]>([]);
  const [loadingCosmetics, setLoadingCosmetics] = useState(true);
  const [equipping, setEquipping] = useState<string|null>(null);
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [analytics, setAnalytics] = useState(true);

  async function loadCosmetics() {
    try {
      const response = await fetch("/api/cosmetics", { cache: "no-store" });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Could not load cosmetics.");
      setCosmetics(body.data ?? []);
    } catch(error) { setMessage(error instanceof Error ? error.message : "Could not load cosmetics."); }
    finally { setLoadingCosmetics(false); }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAnalytics(analyticsEnabled());
      void loadCosmetics();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function equip(cosmeticId: string) {
    if(equipping) return;
    setEquipping(cosmeticId);
    try {
    const response = await fetch("/api/cosmetics", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cosmeticId }),
    });
    const body = await response.json();
    if (!response.ok) {
      setMessage(body.error?.message ?? "Could not equip cosmetic.");
      return;
    }
    setCosmetics(body.data ?? []);
    setMessage("Cosmetic equipped.");
    interactionFeedback();
    window.dispatchEvent(new Event("quickduel:refresh-profile"));
    } catch(error) { setMessage(error instanceof Error ? error.message : "Could not equip cosmetic."); }
    finally { setEquipping(null); }
  }

  async function resetOnboarding() {
    const response = await fetch("/api/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed: false, skipped: false, recommendation: null }),
    });
    if (response.ok) router.push("/onboarding");
    else setMessage("Could not reset the starter sequence.");
  }

  async function deleteAccount() {
    if (confirmation !== "DELETE") return;
    setDeleting(true);
    setMessage(null);
    try {
      const response = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Account deletion failed.");
      router.replace("/");
      router.refresh();
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Account deletion failed. Please try again.");
      setDeleting(false);
    }
  }

  const grouped = Object.groupBy(cosmetics, (cosmetic) => cosmetic.type);

  function toggleAnalytics() {
    const next = !analytics;
    window.localStorage.setItem(ANALYTICS_PREFERENCE_KEY, String(next));
    window.dispatchEvent(new Event("quickduel:analytics-preference"));
    setAnalytics(next);
    setMessage(next ? "Privacy-friendly analytics enabled." : "Analytics disabled on this device.");
  }

  return (
    <main className="min-h-screen">
      <ProductHeader current="profile" />
      <section className="page-shell feature-shell">
        <div className="feature-heading">
          <p className="calm-eyebrow">Profile settings</p>
          <h1>Account and cosmetics</h1>
          <p>Cosmetics change presentation only. They never affect score, matchmaking, or Elo.</p>
        </div>
        {message && <p className="profile-message" role="status">{message}</p>}

        <section className="settings-section"><h2>Appearance</h2><AccentPicker /></section>

        <section className="settings-section">
          <div className="feature-section-heading"><div><h2>Earned cosmetics</h2><p>Earn frames through valid ranked public matches: Precision for five matches at 85% accuracy under the same game and timing rules; Versatility for 80% accuracy in five different games; Champion for 25 wins. No shop or payment flow.</p></div></div>
          <button className="calm-secondary" type="button" disabled={equipping!==null||loadingCosmetics} onClick={async()=>{try{const response=await fetch("/api/cosmetics/achievements",{method:"POST"});const body=await response.json();if(!response.ok)throw new Error(body.error?.message??"Rewards unavailable.");setCosmetics(body.data);setMessage("Achievement eligibility checked.");}catch(error){setMessage(error instanceof Error?error.message:"Rewards unavailable.");}}}>Claim earned rewards</button>
          {loadingCosmetics ? <ContentSkeleton label="Loading cosmetics" rows={3} /> : <div className="cosmetic-groups">
            {Object.entries(grouped).map(([type, items]) => (
              <fieldset key={type}>
                <legend>{type.replaceAll("_", " ").replace(/^./,char=>char.toUpperCase())}</legend>
                {(items ?? []).map((cosmetic) => (
                  <button key={cosmetic.id} type="button" disabled={!cosmetic.owned || equipping !== null} aria-pressed={cosmetic.equipped} onClick={() => void equip(cosmetic.id)}>
                    <span className="qd-cosmetic-name"><span aria-hidden="true" className={`qd-cosmetic-preview qd-cosmetic-${cosmetic.type}`} data-cosmetic={cosmetic.id}>{cosmetic.type === "profile_frame" ? "Q" : cosmetic.type === "division_badge_style" ? "◆" : cosmetic.type === "result_card_theme" ? "▤" : ""}</span>{cosmetic.name}</span><small>{equipping===cosmetic.id ? "Equipping…" : cosmetic.equipped ? "Equipped" : cosmetic.owned ? "Owned" : "Locked"}</small>
                  </button>
                ))}
              </fieldset>
            ))}
          </div>}
        </section>

        <section className="settings-section">
          <div className="feature-section-heading"><div><h2>Starter sequence</h2><p>Replay the unranked three-game introduction and replace your playlist suggestion.</p></div></div>
          <button className="calm-secondary" type="button" onClick={() => void resetOnboarding()}>Reset onboarding</button>
        </section>

        <section className="settings-section">
          <div className="feature-section-heading"><div><h2>Product analytics</h2><p>Allow gameplay statistics, website traffic and performance measurements. QuickDuel never records keystrokes, pointer traces, challenge answers, or advertising identifiers.</p></div></div>
          <button className="calm-secondary" type="button" aria-pressed={analytics} onClick={toggleAnalytics}>
            {analytics ? "Analytics on" : "Analytics off"}
          </button>
          <p className="settings-legal-links"><a href="/privacy">Privacy policy</a><a href="/terms">Terms</a></p>
        </section>

        <section className="settings-section danger-zone">
          <div className="feature-section-heading"><div><h2>Delete account</h2><p>Your personal profile is anonymised, social relationships and invitations are removed, and sign-in is disabled. Aggregate match integrity is preserved.</p></div></div>
          <label>Type DELETE to confirm<input value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="off" /></label>
          <button className="danger-button" type="button" disabled={confirmation !== "DELETE" || deleting} onClick={() => void deleteAccount()}>{deleting ? "Deleting…" : "Delete my account"}</button>
        </section>
      </section>
    </main>
  );
}
