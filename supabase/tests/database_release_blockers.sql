begin;

insert into auth.users (
  id, instance_id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) values
  (
    '00000000-0000-4000-8000-000000000701',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'release-a@example.test', '',
    now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000702',
    '00000000-0000-0000-0000-000000000000',
    'authenticated', 'authenticated', 'release-b@example.test', '',
    now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()
  )
on conflict (id) do nothing;

insert into public.profiles (id, display_name, rating)
values
  ('00000000-0000-4000-8000-000000000701', 'ReleaseA', 1000),
  ('00000000-0000-4000-8000-000000000702', 'ReleaseB', 1000)
on conflict (id) do update set rating = 1000;

-- The migrations-only chain must accept Rhythm Recall's real 13-second reveal.
insert into public.matches (
  id, challenge_seed, game_type, game_version, status, ranked,
  reveal_duration_ms, answer_duration_ms, expires_at
) values (
  '00000000-0000-4000-8000-000000000801', 801, 'rhythm_recall', 1, 'waiting', true,
  13000, 20000, now() + interval '2 minutes'
);

-- Two queued players must pair on heartbeat without another join call.
insert into public.matchmaking_queue (
  user_id, rating, playlist, preferred_game, joined_at, last_seen_at, expires_at
) values
  ('00000000-0000-4000-8000-000000000701', 1000, 'quick', null, now(), now(), now() + interval '20 seconds'),
  ('00000000-0000-4000-8000-000000000702', 1000, 'quick', null, now(), now(), now() + interval '20 seconds');

do $heartbeat$
declare
  result jsonb;
begin
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000701","role":"authenticated"}';
  result := public.heartbeat_matchmaking('quick', null);
  reset role;
  if result ->> 'match_id' is null then
    raise exception 'Heartbeat did not recover two queued players';
  end if;
  if not exists (
    select 1 from public.matches m
    join public.match_players a on a.match_id = m.id and a.user_id = '00000000-0000-4000-8000-000000000701'
    join public.match_players b on b.match_id = m.id and b.user_id = '00000000-0000-4000-8000-000000000702'
    where m.id = (result ->> 'match_id')::uuid
  ) then
    raise exception 'Heartbeat match is missing a participant';
  end if;
end;
$heartbeat$;

-- Waiting hosts can cancel, but ready/active duels cannot erase a ranked match.
insert into public.matches (
  id, challenge_seed, game_type, game_version, status, ranked,
  reveal_duration_ms, answer_duration_ms, expires_at
) values (
  '00000000-0000-4000-8000-000000000802', 802, 'memory_grid', 1, 'active', true,
  2500, 7000, now() + interval '2 minutes'
);
insert into public.private_duels (
  code, host_id, guest_id, selection_kind, game_type, ranked, state, current_match_id
) values (
  'ACTIVE01',
  '00000000-0000-4000-8000-000000000701',
  '00000000-0000-4000-8000-000000000702',
  'game', 'memory_grid', true, 'active',
  '00000000-0000-4000-8000-000000000802'
);
insert into public.private_duels (
  code, host_id, selection_kind, game_type, ranked, state
) values (
  'WAIT0001',
  '00000000-0000-4000-8000-000000000701',
  'game', 'memory_grid', true, 'waiting'
);

do $cancellation$
begin
  set local role authenticated;
  set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000701","role":"authenticated"}';
  begin
    perform public.leave_private_duel('ACTIVE01');
    raise exception 'Active ranked duel cancellation was accepted';
  exception when others then
    if sqlerrm not like '%Active duels cannot be cancelled%' then
      raise;
    end if;
  end;
  perform public.leave_private_duel('WAIT0001');
  reset role;
  if not exists (
    select 1 from public.private_duels
    where code = 'ACTIVE01' and state = 'active'
  ) or not exists (
    select 1 from public.matches
    where id = '00000000-0000-4000-8000-000000000802' and status = 'active'
  ) then
    raise exception 'Active duel or match was cancelled';
  end if;
  if not exists (
    select 1 from public.private_duels
    where code = 'WAIT0001' and state = 'cancelled'
  ) then
    raise exception 'Waiting host cancellation did not persist';
  end if;
end;
$cancellation$;

rollback;
