-- Result screen (like, dislike, add friend, rematch) and online profile stats. Requires 0001, 0003, 0004, 0008. Safe to run again.
begin;
create table if not exists public.match_reactions (
  match_id uuid not null references public.online_matches on delete cascade,
  from_id uuid not null references public.profiles on delete cascade,
  liked boolean not null, primary key (match_id, from_id));
alter table public.match_reactions enable row level security;
revoke all on public.match_reactions from anon, authenticated;
alter table public.online_matches add column if not exists rematch1 timestamptz, add column if not exists rematch2 timestamptz,
  add column if not exists rematch_id uuid;

-- p_action: like, dislike, friend, rematch, look (poll), leave. Only for the two players of a finished match.
create or replace function public.after_match(p_match uuid, p_action text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid(); m online_matches; n online_matches; other uuid; price int; said text; r uuid;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  perform pg_advisory_xact_lock(hashtext('tow.matchmaking'));
  select * into m from online_matches where id = p_match and me in (p1, p2) and status = 'finished' for update;
  if not found then raise exception 'no_match'; end if;
  other := case when me = m.p1 then m.p2 else m.p1 end;
  if p_action in ('like','dislike') then
    insert into match_reactions values (m.id, me, p_action = 'like') on conflict (match_id, from_id) do update set liked = excluded.liked;
  elsif p_action = 'friend' then
    said := friend_send(other);
    if said = 'received' then -- both pressed Add friend: that is an acceptance
      select id into r from friend_requests where from_id = other and to_id = me and status = 'pending';
      perform friend_respond(r, true); said := 'friend';
    end if;
  elsif p_action = 'leave' then
    if me = m.p1 then m.rematch1 := null; else m.rematch2 := null; end if;
  elsif p_action = 'rematch' then
    if (select coins from wallets where player_id = me) < (select fee from online_rooms where room = m.room) then raise exception 'insufficient_funds'; end if;
    if me = m.p1 then m.rematch1 := now(); else m.rematch2 := now(); end if;
  elsif p_action <> 'look' then raise exception 'invalid';
  end if;
  if m.rematch_id is null and m.rematch1 > now() - interval '60 seconds' and m.rematch2 > now() - interval '60 seconds' then
    update online_matches set status = 'cancelled' where status = 'found' and created_at < now() - interval '60 seconds';
    if exists (select 1 from online_matches where status in ('found','active') and (me in (p1, p2) or other in (p1, p2))) then raise exception 'busy'; end if;
    select fee into price from online_rooms where room = m.room;
    if (select count(*) from wallets where player_id in (me, other) and coins >= price) < 2 then raise exception 'insufficient_funds'; end if;
    delete from match_queue where player_id in (me, other);
    insert into online_matches (room, lang, p1, p2) values (m.room, m.lang, m.p1, m.p2) returning id into m.rematch_id;
  end if;
  update online_matches set rematch1 = m.rematch1, rematch2 = m.rematch2, rematch_id = m.rematch_id where id = m.id;
  select * into n from online_matches where id = m.rematch_id and status in ('found','active');
  return jsonb_build_object('said', said,
    'asked', coalesce(case when me = m.p1 then m.rematch2 else m.rematch1 end > now() - interval '60 seconds', false),
    'match', case when n.id is not null then match_view(n, me) end);
end $$;

-- Profile numbers: finished ONLINE matches only. Offline games are never counted.
create or replace function public.my_online_stats() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in'; end if;
  return (select jsonb_build_object(
    'cups', (select coalesce(sum(cups_delta), 0) from transactions where player_id = me and reason = 'online_win'),
    'matches', count(*), 'wins', count(*) filter (where winner = me),
    'losses', count(*) filter (where winner is not null and winner <> me),
    'words', coalesce(sum(case when p1 = me then s1 else s2 end), 0))
    from online_matches where status = 'finished' and me in (p1, p2));
end $$;

revoke execute on function public.after_match(uuid,text), public.my_online_stats() from public, anon, authenticated, service_role;
grant execute on function public.after_match(uuid,text), public.my_online_stats() to authenticated;
commit;
