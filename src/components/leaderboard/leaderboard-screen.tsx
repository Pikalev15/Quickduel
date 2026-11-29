"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { TrophyIcon } from "@/components/ui/icons";
import { getDivision } from "@/lib/divisions";
import { PlayerAvatar } from "@/components/ui/player-avatar";
import { ProductHeader } from "@/components/ui/product-header";

type Leader = {
  rank: number;
  id: string;
  display_name: string;
  rating: number;
  wins: number;
  losses: number;
  draws: number;
  matches_played: number;
  public_code?: string;
};

export function LeaderboardScreen() {
  const [leaders, setLeaders] = useState<Leader[]>([]);
  const [currentCode, setCurrentCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [eligibility, setEligibility] = useState<{
    eligible: boolean;
    linked_identity: boolean;
    remaining_ranked_matches: number;
  } | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [response, profileResponse] = await Promise.all([
        fetch("/api/leaderboard", { cache: "no-store" }),
        fetch("/api/profile", { cache: "no-store" }),
      ]);
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Leaderboard failed.");
      setLeaders(body.data ?? []);
      if (profileResponse.ok) {
        const profileBody = await profileResponse.json();
        setCurrentCode(profileBody.data?.public_code ?? null);
        const eligibilityResponse = await fetch("/api/profile/rank-eligibility", {
          cache: "no-store",
        });
        if (eligibilityResponse.ok) {
          const eligibilityBody = await eligibilityResponse.json();
          setEligibility(eligibilityBody.data);
        }
      }
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Leaderboard unavailable.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <main className="min-h-screen">
      <ProductHeader current="leaderboard" />
      <section className="page-shell feature-shell">
        <div className="feature-heading feature-heading-row">
          <div>
            <TrophyIcon className="mb-4 h-9 w-9 text-[var(--accent)]" />
            <h1 className="route-title">
              Leaderboard
            </h1>
            <p className="mt-4 text-sm text-[var(--muted)]">
              Permanent Elo across all eleven ranked games.
            </p>
          </div>
          <span className="display hidden text-sm tracking-[0.12em] text-[var(--muted)] sm:block">
            Top 100
          </span>
        </div>
        {eligibility && !eligibility.eligible && (
          <div className="provisional-rank-notice" role="status">
            <strong>{eligibility.remaining_ranked_matches > 0 ? "Complete your placements" : "Public rank not yet eligible"}</strong>
            <span>
              {!eligibility.linked_identity
                ? eligibility.remaining_ranked_matches > 0 ? `Link your account and complete ${eligibility.remaining_ranked_matches} more placement matches to appear publicly.` : "Placements complete. Link your account to appear publicly."
                : eligibility.remaining_ranked_matches > 0 ? `Complete ${eligibility.remaining_ranked_matches} more ranked human ${eligibility.remaining_ranked_matches === 1 ? "match" : "matches"} to establish your division.` : "Your account must be eligible for public ranking."}
            </span>
          </div>
        )}

        {loading ? (
          <div className="grid gap-1 py-8" aria-label="Loading leaderboard">
            {Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className="h-16 animate-pulse bg-[var(--surface)]"
              />
            ))}
          </div>
        ) : error ? (
          <div className="my-10 border-l-2 border-[var(--danger)] bg-[var(--surface)] p-6">
            <h2 className="display text-2xl">Ranks unavailable</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">{error}</p>
            <Button className="mt-5" onClick={() => void load()}>
              Retry
            </Button>
          </div>
        ) : leaders.length === 0 ? (
          <div className="py-20 text-center">
            <h2 className="display text-4xl">The board is open</h2>
            <p className="mt-3 text-[var(--muted)]">
              Complete the first ranked duel to take the top spot.
            </p>
          </div>
        ) : (
          <div className="qd-table-surface mt-8 overflow-x-auto border border-[var(--border)]">
            <table className="w-full min-w-[680px] border-collapse text-left">
              <thead className="bg-[var(--surface)] text-xs tracking-[0.12em] text-[var(--muted)]">
                <tr>
                  <th className="px-5 py-4">RANK</th>
                  <th className="px-5 py-4">DUELIST</th>
                  <th className="px-5 py-4 text-right">RATING</th>
                  <th className="px-5 py-4">DIVISION</th>
                  <th className="px-5 py-4 text-right">WINS</th>
                  <th className="px-5 py-4 text-right">LOSSES</th>
                  <th className="px-5 py-4 text-right">MATCHES</th>
                </tr>
              </thead>
              <tbody>
                {leaders.map((leader) => (
                  <tr
                    key={leader.id}
                    className={`border-t border-[var(--border)] transition hover:bg-[var(--surface)] ${
                      leader.public_code === currentCode
                        ? "bg-[var(--surface)]"
                        : ""
                    }`}
                  >
                    <td className="display px-5 py-4 text-xl text-[var(--accent)]">
                      {leader.rank}
                    </td>
                    <td className="px-5 py-4 font-bold">
                      <span className="qd-player-name"><PlayerAvatar name={leader.display_name} code={leader.public_code} />{leader.display_name}</span>
                      {leader.public_code === currentCode && (
                        <span className="ml-3 text-xs text-[var(--accent)]">
                          YOU
                        </span>
                      )}
                    </td>
                    <td className="display px-5 py-4 text-right text-xl">
                      {leader.rating}
                    </td>
                    <td className="px-5 py-4">{getDivision(leader.rating).name}</td>
                    <td className="px-5 py-4 text-right">{leader.wins}</td>
                    <td className="px-5 py-4 text-right">{leader.losses}</td>
                    <td className="px-5 py-4 text-right">
                      {leader.matches_played}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
