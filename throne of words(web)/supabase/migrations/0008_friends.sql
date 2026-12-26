-- Friends: presence, requests, friendships and match invites. Requires 0001, 0003, 0004. Adds only. Safe to run again.
begin;
create table if not exists public.friend_presence (player_id uuid primary key references public.profiles on delete cascade, seen_at timestamptz not null);
create table if not exists public.friendships (
  a uuid not null references public.profiles on delete cascade, b uuid not null references public.profiles on delete cascade,
  primary key (a, b), check (a < b));
create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles on delete cascade, to_id uuid not null references public.profiles on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','rejected','cancelled')),
  created_at timestamptz not null default now(), check (from_id <> to_id));
create unique index if not exists friend_requests_pair on public.friend_requests (least(from_id, to_id), greatest(from_id, to_id)) where status = 'pending';
create table if not exists public.friend_invites (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles on delete cascade, to_id uuid not null references public.profiles on delete cascade,
  room int not null references public.online_rooms, lang text not null check (lang in ('fa','en')),
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')),
  match_id uuid references public.online_matches on delete set null, created_at timestamptz not null default now());

-- No direct access at all: players only reach these tables through the functions below.
alter table public.friend_presence enable row level security;
alter table public.friendships enable row level security;
alter table public.friend_requests enable row level security;
alter table public.friend_invites enable row level security;
revoke all on public.friend_presence, public.friendships, public.friend_requests, public.friend_invites from anon, authenticated;

create or replace function public.friend_me() returns uuid language plpgsql stable security definer set search_path = public, pg_temp as $$
begin if auth.uid() is null then raise exception 'not_signed_in'; end if; return auth.uid(); end $$;

create or replace function public.friend_card(p uuid) returns jsonb language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('id', x.id, 'name', x.name, 'avatar', x.avatar, 'code', x.player_code,
    'online', coalesce((select seen_at > now() - interval '70 seconds' from friend_presence where player_id = x.id), false))
  from profiles x where x.id = p $$;

create or replace function public.is_friend(x uuid, y uuid) returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from friendships where a = least(x, y) and b = greatest(x, y)) $$;

-- Heartbeat. Returns the newest invite for me, and my own accepted invite whose match is waiting.
create or replace function public.friends_ping() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := friend_me();
begin
  insert into friend_presence values (me, now()) on conflict (player_id) do update set seen_at = now();
  return jsonb_build_object(
    'incoming', (select jsonb_build_object('id', i.id, 'room', i.room, 'lang', i.lang, 'from', friend_card(i.from_id)) from friend_invites i
      where i.to_id = me and i.status = 'pending' and i.created_at > now() - interval '60 seconds' order by i.created_at desc limit 1),
    'outgoing', (select jsonb_build_object('id', i.id, 'status', i.status, 'to', friend_card(i.to_id),
        'match', case when m.status = 'found' then match_view(m, me) end)
      from friend_invites i left join online_matches m on m.id = i.match_id
      where i.from_id = me and i.status <> 'cancelled' and i.created_at > now() - interval '60 seconds' order by i.created_at desc limit 1));
end $$;

create or replace function public.friends_state(p_q text default '', p_page int default 1) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := friend_me(); q text := lower(btrim(coalesce(p_q, ''))); n int; pages int; pg int; rows jsonb;
begin
  with mine as (select case when a = me then b else a end as id from friendships where me in (a, b))
  select count(*) into n from mine join profiles p using (id) where q = '' or position(q in lower(coalesce(p.name, p.player_code))) > 0;
  pages := greatest(1, ceil(n / 4.0)::int); pg := least(greatest(coalesce(p_page, 1), 1), pages);
  select coalesce(jsonb_agg(friend_card(t.id) order by t.k, t.id), '[]') into rows from (
    select p.id, lower(coalesce(p.name, p.player_code)) as k from friendships f
      join profiles p on p.id = case when f.a = me then f.b else f.a end
     where me in (f.a, f.b) and (q = '' or position(q in lower(coalesce(p.name, p.player_code))) > 0)
     order by k, p.id limit 4 offset (pg - 1) * 4) t;
  return friends_ping() || jsonb_build_object('friends', rows, 'page', pg, 'pages', pages,
    'total', (select count(*) from friendships where me in (a, b)),
    'received', (select coalesce(jsonb_agg(friend_card(from_id) || jsonb_build_object('request', id) order by created_at desc), '[]')
      from friend_requests where to_id = me and status = 'pending'),
    'sent', (select coalesce(jsonb_agg(friend_card(to_id) || jsonb_build_object('request', id) order by created_at desc), '[]')
      from friend_requests where from_id = me and status = 'pending'));
end $$;

-- By exact Player ID or the start of a name. Presence is not revealed to strangers.
create or replace function public.friend_search(p_q text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := friend_me(); q text := lower(btrim(coalesce(p_q, '')));
begin
  if char_length(q) < 2 then return '[]'; end if;
  return (select coalesce(jsonb_agg(friend_card(t.id) - 'online' || jsonb_build_object('relation', case
      when t.id = me then 'self' when is_friend(me, t.id) then 'friend'
      when exists (select 1 from friend_requests where from_id = me and to_id = t.id and status = 'pending') then 'sent'
      when exists (select 1 from friend_requests where to_id = me and from_id = t.id and status = 'pending') then 'received'
      else 'none' end)), '[]')
    from (select id from profiles where player_code = q or position(q in lower(name)) = 1
          order by (player_code = q) desc, (lower(name) = q) desc, name limit 5) t);
end $$;

create or replace function public.friend_send(p_to uuid) returns text language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := friend_me(); r friend_requests;
begin
  if p_to = me then return 'self'; end if;
  if not exists (select 1 from profiles where id = p_to) then raise exception 'no_player'; end if;
  perform pg_advisory_xact_lock(hashtext('tow.friends'));
  if is_friend(me, p_to) then return 'friend'; end if;
  select * into r from friend_requests where status = 'pending' and least(from_id, to_id) = least(me, p_to) and greatest(from_id, to_id) = greatest(me, p_to);
  if found then return case when r.from_id = me then 'sent' else 'received' end; end if;
  if (select count(*) from friend_requests where from_id = me and status = 'pending') >= 50 then raise exception 'too_many'; end if;
  insert into friend_requests (from_id, to_id) values (me, p_to);
  return 'ok';
end $$;

-- Only the receiver can accept or reject; only the sender can cancel.
create or replace function public.friend_respond(p_id uuid, p_accept boolean) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := friend_me(); r friend_requests;
begin
  perform pg_advisory_xact_lock(hashtext('tow.friends'));
  update friend_requests set status = case when p_accept then 'accepted' else 'rejected' end
    where id = p_id and to_id = me and status = 'pending' returning * into r;
  if not found then raise exception 'no_request'; end if;
  if p_accept then insert into friendships values (least(me, r.from_id), greatest(me, r.from_id)) on conflict do nothing; end if;
end $$;

create or replace function public.friend_cancel(p_id uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update friend_requests set status = 'cancelled' where id = p_id and from_id = friend_me() and status = 'pending';
  if not found then raise exception 'no_request'; end if;
end $$;

create or replace function public.friend_remove(p_other uuid) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := friend_me();
begin
  delete from friendships where a = least(me, p_other) and b = greatest(me, p_other);
  update friend_invites set status = 'cancelled' where status = 'pending' and least(from_id, to_id) = least(me, p_other) and greatest(from_id, to_id) = greatest(me, p_other);
end $$;

-- Nothing is charged here: fees move in ready_match, as for any online match.
create or replace function public.invite_send(p_friend uuid, p_room int, p_lang text) returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := friend_me(); price int;
begin
  if not is_friend(me, p_friend) then raise exception 'not_friend'; end if;
  select fee into price from online_rooms where room = p_room;
  if not found then raise exception 'no_room'; end if;
  if coalesce((select coins from wallets where player_id = me), 0) < price then raise exception 'insufficient_funds'; end if;
  if not coalesce((select seen_at > now() - interval '70 seconds' from friend_presence where player_id = p_friend), false) then raise exception 'offline'; end if;
  update friend_invites set status = 'cancelled' where from_id = me and status = 'pending';
  insert into friend_invites (from_id, to_id, room, lang) values (me, p_friend, p_room, p_lang);
end $$;

create or replace function public.invite_respond(p_id uuid, p_accept boolean, p_lang text) returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := friend_me(); i friend_invites; m online_matches; price int;
begin
  perform pg_advisory_xact_lock(hashtext('tow.matchmaking'));
  select * into i from friend_invites where id = p_id and to_id = me and status = 'pending' and created_at > now() - interval '60 seconds' for update;
  if not found or not is_friend(me, i.from_id) then raise exception 'no_invite'; end if;
  if not p_accept then update friend_invites set status = 'declined' where id = i.id; return null; end if;
  if p_lang is distinct from i.lang then raise exception 'language'; end if;
  update online_matches set status = 'cancelled' where status = 'found' and created_at < now() - interval '60 seconds';
  if exists (select 1 from online_matches where status in ('found','active') and (me in (p1, p2) or i.from_id in (p1, p2))) then raise exception 'busy'; end if;
  select fee into price from online_rooms where room = i.room;
  if (select count(*) from wallets where player_id in (me, i.from_id) and coins >= price) < 2 then raise exception 'insufficient_funds'; end if;
  delete from match_queue where player_id in (me, i.from_id);
  insert into online_matches (room, lang, p1, p2) values (i.room, i.lang, i.from_id, me) returning * into m;
  update friend_invites set status = 'accepted', match_id = m.id where id = i.id;
  return match_view(m, me);
end $$;

revoke execute on function public.friend_me(), public.friend_card(uuid), public.is_friend(uuid,uuid), public.friends_ping(), public.friends_state(text,int),
  public.friend_search(text), public.friend_send(uuid), public.friend_respond(uuid,boolean), public.friend_cancel(uuid), public.friend_remove(uuid),
  public.invite_send(uuid,int,text), public.invite_respond(uuid,boolean,text) from public, anon, authenticated, service_role;
grant execute on function public.friends_ping(), public.friends_state(text,int), public.friend_search(text), public.friend_send(uuid),
  public.friend_respond(uuid,boolean), public.friend_cancel(uuid), public.friend_remove(uuid), public.invite_send(uuid,int,text),
  public.invite_respond(uuid,boolean,text) to authenticated;
commit;
