-- Local throwaway database only; run right after 0008_friends.test.sql (accounts c, d, e).
\set ON_ERROR_STOP on
create or replace function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c is not true then raise exception 'FAIL %', label; end if; raise notice 'PASS %', label; end $$;
create or replace function pg_temp.u(x text) returns void language sql as $$
  select set_config('test.uid', '00000000-0000-0000-0000-00000000000' || x, false) $$;
update online_matches set status = 'cancelled';
delete from friendships; delete from friend_requests;
select pg_temp.u('c'); select find_match(1,'en'); select pg_temp.u('d'); select find_match(1,'en')->>'match_id' as m \gset
select ready_match(:'m'); select pg_temp.u('c'); select ready_match(:'m');
select play_match(:'m', p_leave => true);
select pg_temp.ok((after_match(:'m','like'))->>'match' is null, 'like stored');
select after_match(:'m','dislike');
select pg_temp.ok((select count(*) = 1 and not bool_or(liked) from match_reactions), 'one reaction per player');
select pg_temp.ok(after_match(:'m','friend')->>'said' = 'ok', 'friend request from result');
select pg_temp.u('d'); select pg_temp.ok(after_match(:'m','friend')->>'said' = 'friend', 'both pressed: friends');
select pg_temp.ok(after_match(:'m','rematch')->>'match' is null, 'one side waits');
select pg_temp.u('c'); select pg_temp.ok((after_match(:'m','look')->>'asked')::boolean, 'opponent sees the ask');
select after_match(:'m','rematch')->'match'->>'match_id' as n \gset
select pg_temp.u('d'); select pg_temp.ok(after_match(:'m','look')->'match'->>'match_id' = :'n', 'same rematch for both');
select ready_match(:'n'); select pg_temp.u('c'); select pg_temp.ok(ready_match(:'n')->>'status' = 'active', 'rematch starts');
select pg_temp.u('d'); select pg_temp.ok(my_online_stats()->>'wins' = '1' and my_online_stats()->>'matches' = '1' and my_online_stats()->>'cups' = '5', 'winner stats');
select pg_temp.u('c'); select pg_temp.ok(my_online_stats()->>'losses' = '1', 'loser stats');
select pg_temp.u('e'); select pg_temp.ok(my_online_stats()->>'matches' = '0', 'no online match, nothing counted');
