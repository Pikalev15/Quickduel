# QuickDuel full-game review — 2026-11-29

## Scope and evidence

Reviewed the complete game at `fa33414` (`origin/main` before this work), the open avatar/design draft, all thirteen active games, practice/ranked/private/daily/Workshop flows, frontend routes, API handlers, applied Supabase migrations, staged SQL, CI, and the existing playtest/release documentation.

Three read-only audits covered gameplay/scoring, product/frontend, and backend/security. The findings were then checked against the real project commands and a disposable local Supabase database. No fresh human playtest, production two-user match, or production database change had been completed at the time of this report.

## Release-focused changes

| PR | Status | Purpose |
| --- | --- | --- |
| [#20](https://github.com/Pikalev15/Quickduel/pull/20) | Merged | Align displayed Memory Grid timing and game documentation with the authoritative engine. |
| [#23](https://github.com/Pikalev15/Quickduel/pull/23) | Merged | Frontend recovery, accessibility, privacy copy, Colour Recall completion, history reconstruction, OAuth redirect validation, and Playwright runner compatibility. |
| [#21](https://github.com/Pikalev15/Quickduel/pull/21) | Open | Authoritative winner display, timeout semantics, deadline retry, idempotent submissions, explicit expiry failures, and the 71-second Frequency budget. |
| [#22](https://github.com/Pikalev15/Quickduel/pull/22) | Open | Public recall-share allowlist and invalidated-match share suppression. |
| [#24](https://github.com/Pikalev15/Quickduel/pull/24) | Open | Migrations-only Rhythm constraint, heartbeat pairing recovery, and active private-duel cancellation rules. |
| [#19](https://github.com/Pikalev15/Quickduel/pull/19) | Closed | Avatar/design expansion was not required for the release-blocking review and can resume separately. |

## Fixed release blockers

### Competitive integrity

- The browser no longer recomputes a winner with tie-breaks that differ from PostgreSQL. It displays the authoritative `winner_id`.
- Timeout receipts no longer create scored submissions. One valid answer versus a timeout is a forfeit; two idle players are a double timeout with no Elo, placement, season, or statistics credit.
- Deadline games retry transient failures inside the transport grace window.
- Identical submission retries are idempotent. Conflicting retries remain rejected and no longer create an abuse flag.
- An expired RPC fails explicitly instead of returning success for an answer that was not stored.
- Frequency Recall has a 71-second match budget, covering five complete 4s reveal + 8.2s answer + 2s feedback rounds plus the existing grace period.

### Database lifecycle

- A forward migration allows Rhythm Recall's required 13-second reveal in the migrations-only chain.
- Matchmaking heartbeats can recover two players who were concurrently queued inside the join debounce window.
- A participant can no longer cancel a ready/active private duel and erase a ranked result without the timeout/forfeit lifecycle.

### Privacy and moderation

- Public Frequency/Colour shares expose only totals, best/closest round, average error/distance, per-round scores, and answered flags. Targets, guesses, signed errors, and submissions are excluded.
- Invalidated matches no longer remain publicly shareable.
- OAuth redirects reject external and backslash variants.
- Failed Google linking is visible on Home.

### Frontend reliability and accessibility

- Quick Play always clears its busy state and exposes recoverable failures.
- Private-duel ranked eligibility follows the active game/playlist selection and cannot trap an invalid checked-and-disabled state.
- Colour Recall auto-submits a completed run and preserves partial-credit timeout answers.
- Onboarding and account deletion no longer report success or hang after failed requests.
- Invalidated matches render as neutral results.
- Workshop history reconstructs the exact persisted challenge rules.
- The profile drawer manages keyboard focus; Typing Sprint exposes the current word without rapid live-stat announcements.
- The leaderboard highlights the current player by public code.
- Dark-theme preview contrast, match-chat background, Number Order target bounds, empty leaderboard copy, and Reaction timing copy were corrected.
- The browser CI job uses Ubuntu 24.04 because Playwright 1.63 dependency installation fails on the current Ubuntu 26.04 image.

## Verification completed

- `npm run check:copy`
- `npm run lint`
- `npm run typecheck`
- `npm test` — 160 baseline, 161 integrity, 170 frontend tests passed on their respective branches
- `npm run build`
- `npm audit --omit=dev --audit-level=high` — zero production vulnerabilities
- Targeted Playwright regressions for winner parity, deadline retry, timeout behavior, Colour Recall completion, invalidated results, leaderboard identity, profile focus, deletion failure, typing accessibility, and share rendering
- Full Playwright baseline reached 94/96, then 99/100 after fixes; the remaining failures were slow hydration, a Chromium crash under temporary-directory pressure, and a Reaction timing-window flake. The affected paths passed after explicit hydration waits, a disk-backed Playwright temp directory, and a deterministic missed-tap rewrite. PR #23's GitHub browser job passed all checks.
- Disposable Supabase validation passed for:
  - competitive policy grants;
  - 18 current duration and privilege assertions;
  - timeout marker, duplicate retry, expired submission, and Frequency budget regressions;
  - public-share privacy and invalidation;
  - migrations-only Rhythm insertion, heartbeat pairing, active cancellation rejection, and waiting-host cancellation.

## Remaining known risks

These are not fixed by the release-focused PRs and should be tracked before broad public launch or prize/wager-style competition:

1. **Competitive enforcement coverage.** Ranked private creation/join, rematches, series advancement, selected opponents, and stale queue rows do not yet share one complete enforcement/eligibility gate.
2. **Overlapping active matches.** Public queue, private duels, and rematches do not yet enforce one active competitive match per user in a single shared locked path.
3. **Profile column privacy.** Authenticated clients can still read sensitive profile columns such as internal UUID, exact activity, deletion state, and account state.
4. **Account deletion atomicity.** Auth deletion can fail after the database deletion commits; cosmetics, analytics ownership, and active matches need an idempotent deletion state machine.
5. **Production readiness depth.** The schema preflight verifies readiness but not every exact grant, trigger, RLS state, constraint, and migration ledger required by cutover.
6. **Telemetry and error abuse.** Client analytics events remain forgeable, and the unauthenticated error-report endpoint lacks rate limiting/deduplication.
7. **Rate-limit retention.** Historical buckets still need scheduled cleanup even after action allowlists are applied.
8. **Secure Recall recovery.** A lost round-submission response can be blocked by the route helper before SQL's idempotent retry path.
9. **Private series edge cases.** Draws can consume a best-of series without either player reaching the required wins, and a pre-start cancelled round can leave the series pointing at a terminal match.
10. **Game-specific edge cases.** Pattern Complete's released v1 sixth rule has an ambiguous answer key; Dot Estimate can visually overlap dots; 8×8 Workshop cells can fall below the intended touch size; invalidated matches still affect historical streaks/statistics; Daily auto-submit can latch after one failed request; Frequency listen acknowledgement lacks late recovery.
11. **Production Auth configuration.** Whether confirmed email accounts can qualify for public ranking depends on production Auth settings and intended Google-only policy.

## Decision

Merge the release-focused PRs once their exact-head CI is green and the authorized production migrations have been applied and smoke-tested. Do not describe the game as fully launch-ready until the remaining enforcement, overlap, profile-privacy, and deletion-state risks are closed. Existing feature breadth is strong, but it is not evidence of demand, retention, or production reliability.
