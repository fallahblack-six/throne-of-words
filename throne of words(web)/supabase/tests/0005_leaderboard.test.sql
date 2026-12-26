-- Local only, after 0004_match.test.sql.
\set ON_ERROR_STOP on
select set_config('test.uid', '00000000-0000-0000-0000-00000000000c', false);
do $$ begin
  if (select count(*) from leaderboard(null)) < 1 or (select max(rank) from leaderboard(null) where cups = (select max(cups) from leaderboard(null))) <> 1
    or (select count(*) from leaderboard(now() + interval '1 day')) <> 0 then raise exception 'FAIL leaderboard'; end if;
  raise notice 'PASS leaderboard';
end $$;
