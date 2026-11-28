begin;

-- Rhythm Recall always exposes three complete rhythms. Keep the migrations-only
-- chain compatible with the 13-second reveal returned by game_reveal_duration.
alter table public.matches
  drop constraint matches_reveal_duration_ms_check,
  add constraint matches_reveal_duration_ms_check check (
    reveal_duration_ms between 0 and 10000
    or (game_type = 'rhythm_recall' and reveal_duration_ms = 13000)
  );

commit;
