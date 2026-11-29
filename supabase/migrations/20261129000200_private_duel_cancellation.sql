begin;

-- Waiting hosts may cancel an unstarted room. Once a duel is ready or active,
-- leaving must use the authoritative match timeout/forfeit lifecycle rather than
-- erasing a ranked result without consequence.
create or replace function public.leave_private_duel(requested_code text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  duel_row public.private_duels;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  select * into duel_row from public.private_duels
  where code = upper(requested_code) for update;
  if not found or (auth.uid() is distinct from duel_row.host_id and auth.uid() is distinct from duel_row.guest_id) then
    raise exception 'Duel not found';
  end if;
  if duel_row.state = 'waiting' and auth.uid() = duel_row.host_id then
    update public.private_duels set state = 'cancelled' where id = duel_row.id;
  elsif duel_row.state in ('ready', 'active') then
    raise exception 'Active duels cannot be cancelled. Close the match to use the timeout rules.';
  end if;
  return public.get_private_duel(requested_code);
end;
$$;

commit;
