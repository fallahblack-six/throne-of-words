-- Online stage 1: rooms, waiting queue, pairing, entry-fee escrow. Adds only; deletes no data. Safe to run again.
-- Requires 0001. ready_match / refund_match are NOT callable by players until payout (next stages) exists.
begin;
create table if not exists public.online_rooms (room int primary key, fee int not null check (fee > 0));
insert into public.online_rooms values (1,100),(2,500),(3,4000),(4,20000),(5,100000)
  on conflict (room) do update set fee = excluded.fee;
create table if not exists public.match_queue (
  player_id uuid primary key references public.profiles on delete cascade,
  room int not null references public.online_rooms,
  joined_at timestamptz not null default now(), seen_at timestamptz not null default now());
create table if not exists public.online_matches (
  id uuid primary key default gen_random_uuid(),
  room int not null references public.online_rooms,
  p1 uuid not null references public.profiles, p2 uuid not null references public.profiles,
  status text not null default 'found' check (status in ('found','active','finished','cancelled','refunded')),
  p1_ready boolean not null default false, p2_ready boolean not null default false,
  pot int not null default 0 check (pot >= 0),
  created_at timestamptz not null default now(), check (p1 <> p2));
alter table public.online_rooms enable row level security;
alter table public.match_queue enable row level security;
alter table public.online_matches enable row level security;
revoke all on public.online_rooms, public.match_queue, public.online_matches from anon, authenticated;
grant select on public.online_rooms, public.online_matches to authenticated;
drop policy if exists rooms_read on public.online_rooms;
create policy rooms_read on public.online_rooms for select to authenticated using (true);
drop policy if exists own_matches on public.online_matches;
create policy own_matches on public.online_matches for select to authenticated using (auth.uid() in (p1, p2));

-- What a player may know about a match, including the opponent's public profile.
create or replace function public.match_view(m public.online_matches, me uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('match_id', m.id, 'room', m.room, 'status', m.status,
    'opponent', jsonb_build_object('name', p.name, 'avatar', p.avatar, 'player_code', p.player_code))
  from profiles p where p.id = case when me = m.p1 then m.p2 else m.p1 end $$;

-- Called every few seconds while searching (this is also the heartbeat).
create or replace function public.find_match(p_room int) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid(); price int; m online_matches; other uuid;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select fee into price from online_rooms where room = p_room;
  if not found then raise exception 'no_room'; end if;
  perform pg_advisory_xact_lock(hashtext('tow.matchmaking'));
  update online_matches set status = 'cancelled' where status = 'found' and created_at < now() - interval '60 seconds';
  select * into m from online_matches where status in ('found','active') and me in (p1, p2) limit 1;
  if found then return match_view(m, me); end if;
  if coalesce((select coins from wallets where player_id = me), 0) < price then
    delete from match_queue where player_id = me; raise exception 'insufficient_funds'; end if;
  insert into match_queue (player_id, room) values (me, p_room)
    on conflict (player_id) do update set room = excluded.room, seen_at = now();
  select q.player_id into other from match_queue q join wallets w on w.player_id = q.player_id
   where q.room = p_room and q.player_id <> me and q.seen_at > now() - interval '15 seconds' and w.coins >= price
   order by q.joined_at limit 1;
  if other is null then return jsonb_build_object('status', 'searching'); end if;
  delete from match_queue where player_id in (me, other);
  insert into online_matches (room, p1, p2) values (p_room, other, me) returning * into m;
  return match_view(m, me);
end $$;

-- Cancel is free: nothing has been charged yet.
create or replace function public.cancel_search() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  perform pg_advisory_xact_lock(hashtext('tow.matchmaking'));
  delete from match_queue where player_id = auth.uid();
  update online_matches set status = 'cancelled' where status = 'found' and auth.uid() in (p1, p2);
end $$;

-- When both are ready, both fees move into the pot in one transaction, or neither does.
create or replace function public.ready_match(p_match uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid(); m online_matches; price int;
begin
  select * into m from online_matches where id = p_match and me in (p1, p2) for update;
  if not found then raise exception 'no_match'; end if;
  if m.status <> 'found' then return match_view(m, me); end if;
  update online_matches set p1_ready = p1_ready or me = p1, p2_ready = p2_ready or me = p2
    where id = m.id returning * into m;
  if m.p1_ready and m.p2_ready then
    select fee into price from online_rooms where room = m.room;
    perform apply_tx(x, 'match:' || m.id || ':entry', -price, 0, 0, 'online_entry')
      from unnest(array[least(m.p1, m.p2), greatest(m.p1, m.p2)]) as x;
    update online_matches set status = 'active', pot = price * 2 where id = m.id returning * into m;
  end if;
  return match_view(m, me);
end $$;

-- System failure: give both fees back, once. Server only.
create or replace function public.refund_match(p_match uuid) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare m online_matches;
begin
  select * into m from online_matches where id = p_match for update;
  if not found or m.status <> 'active' then return; end if;
  perform apply_tx(x, 'match:' || m.id || ':refund', m.pot / 2, 0, 0, 'online_refund')
    from unnest(array[least(m.p1, m.p2), greatest(m.p1, m.p2)]) as x;
  update online_matches set status = 'refunded', pot = 0 where id = m.id;
end $$;

revoke execute on function public.match_view(public.online_matches,uuid), public.find_match(int), public.cancel_search(),
  public.ready_match(uuid), public.refund_match(uuid) from public, anon, authenticated, service_role;
grant execute on function public.find_match(int), public.cancel_search() to authenticated;
grant execute on function public.refund_match(uuid) to service_role;
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') and not exists
    (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'online_matches')
  then alter publication supabase_realtime add table public.online_matches; end if;
end $$;
commit;
