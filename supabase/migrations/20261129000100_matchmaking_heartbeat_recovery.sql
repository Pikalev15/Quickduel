begin;

-- Heartbeats must be allowed to attempt pairing even when the caller's previous
-- heartbeat is still inside the join debounce window. Otherwise two concurrent
-- joins can leave both players queued forever.
create or replace function public.heartbeat_matchmaking(
  requested_playlist text default 'quick',
  requested_game text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  delete from public.matchmaking_queue where expires_at <= now();
  update public.matchmaking_queue
  set last_seen_at = now() - interval '1 second', expires_at = now() + interval '20 seconds'
  where user_id = auth.uid();
  return public.join_matchmaking(requested_playlist, requested_game);
end;
$$;

commit;
