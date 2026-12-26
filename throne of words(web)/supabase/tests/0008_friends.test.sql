-- Local throwaway database only, after 0001, 0003, 0004, 0008. Two accounts: c and d, plus stranger e.
\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-00000000000c'),('00000000-0000-0000-0000-00000000000d'),('00000000-0000-0000-0000-00000000000e');
update profiles set name = 'Cyrus' where id::text like '%c';
update profiles set name = 'Dana' where id::text like '%d';
insert into words select 'en','x','A','a'||g from generate_series(1,3) g on conflict do nothing;
create or replace function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c is not true then raise exception 'FAIL %', label; end if; raise notice 'PASS %', label; end $$;
create or replace function pg_temp.u(x text) returns void language sql as $$
  select set_config('test.uid', '00000000-0000-0000-0000-00000000000' || x, false) $$;
create or replace function pg_temp.id(x text) returns uuid language sql as $$ select ('00000000-0000-0000-0000-00000000000'||x)::uuid $$;
create or replace function pg_temp.req() returns uuid language sql as $$ select (friends_state()->'received'->0->>'request')::uuid $$;

select pg_temp.u('c');
select pg_temp.ok(friend_search('dan')->0->>'relation' = 'none', 'search finds a player');
select pg_temp.ok(friend_send(pg_temp.id('c')) = 'self', 'no request to self');
select pg_temp.ok(friend_send(pg_temp.id('d')) = 'ok' and friend_send(pg_temp.id('d')) = 'sent', 'no duplicate request');
select pg_temp.u('d');
select pg_temp.ok(friend_send(pg_temp.id('c')) = 'received', 'no reverse duplicate');
select friend_respond(pg_temp.req(), false);
select pg_temp.ok((friends_state()->>'total')::int = 0 and jsonb_array_length(friends_state()->'received') = 0, 'reject');
select pg_temp.u('c'); select friend_send(pg_temp.id('d'));
select friend_cancel((friends_state()->'sent'->0->>'request')::uuid);
select pg_temp.u('d'); select pg_temp.ok(pg_temp.req() is null, 'cancel');
select pg_temp.u('c'); select friend_send(pg_temp.id('d'));
select pg_temp.u('d'); select friend_respond(pg_temp.req(), true);
select pg_temp.ok((friends_state()->>'total')::int = 1, 'accept: receiver has friend');
select pg_temp.u('c');
select pg_temp.ok((friends_state('da')->'friends'->0->>'name') = 'Dana' and friends_state('zz')->'friends' = '[]', 'friend list and search');
select pg_temp.ok(friend_send(pg_temp.id('d')) = 'friend', 'already friends');
select pg_temp.u('d'); select friends_ping();
select pg_temp.u('c');
select pg_temp.ok((friends_state()->'friends'->0->>'online')::boolean, 'online');
update friend_presence set seen_at = now() - interval '2 minutes' where player_id = pg_temp.id('d');
select pg_temp.ok(not (friends_state()->'friends'->0->>'online')::boolean, 'offline');
select pg_temp.u('d'); select friends_ping(); select pg_temp.u('c');
select invite_send(pg_temp.id('d'), 1, 'en');
select pg_temp.u('e');
do $$ begin perform invite_respond((select id from friend_invites where status='pending'), true, 'en'); raise exception 'FAIL stranger';
exception when others then if sqlerrm <> 'no_invite' then raise; end if; raise notice 'PASS stranger cannot accept'; end $$;
select pg_temp.u('d');
select pg_temp.ok(friends_ping()->'incoming'->>'room' = '1', 'invite arrives');
select invite_respond((friends_ping()->'incoming'->>'id')::uuid, true, 'en')->>'match_id' as m \gset
select pg_temp.u('c');
select pg_temp.ok(friends_ping()->'outgoing'->'match'->>'match_id' = :'m', 'inviter gets the same match');
select ready_match(:'m'); select pg_temp.u('d');
select pg_temp.ok(ready_match(:'m')->>'status' = 'active', 'both ready: match starts');
select friend_remove(pg_temp.id('c'));
select pg_temp.u('c'); select pg_temp.ok((friends_state()->>'total')::int = 0, 'remove for both');
set role authenticated;
do $$ begin perform * from friendships; raise exception 'FAIL direct read';
exception when insufficient_privilege then raise notice 'PASS tables closed'; end $$;
reset role;
