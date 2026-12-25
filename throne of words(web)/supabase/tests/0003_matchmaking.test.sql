-- Local test only (needs a throwaway database with auth stubs). Never run on the real project.
\set ON_ERROR_STOP on
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b');
create or replace function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c is not true then raise exception 'FAIL %', label; end if; raise notice 'PASS %', label; end $$;
create or replace function pg_temp.as_user(x text) returns void language sql as $$
  select set_config('test.uid', '00000000-0000-0000-0000-00000000000' || x, false) $$;
select pg_temp.as_user('a');
select pg_temp.ok(find_match(1)->>'status' = 'searching', 'first player waits');
select cancel_search();
select pg_temp.ok((select count(*) from match_queue) = 0 and (select sum(coins) from wallets) = 1000, 'cancel is free');
do $$ begin perform find_match(3); raise exception 'FAIL poor player queued';
exception when others then if sqlerrm <> 'insufficient_funds' then raise; end if; raise notice 'PASS insufficient funds refused'; end $$;
select find_match(1);
select pg_temp.as_user('b');
select pg_temp.ok(find_match(1)->>'status' = 'found', 'second player pairs');
select id as m from online_matches where status = 'found' \gset
select ready_match(:'m');
select pg_temp.ok((select sum(coins) from wallets) = 1000, 'one ready: nothing charged');
select pg_temp.as_user('a');
select ready_match(:'m'); select ready_match(:'m');
select pg_temp.ok((select pot from online_matches where id = :'m') = 200 and (select sum(coins) from wallets) = 800, 'both charged exactly once');
select refund_match(:'m'); select refund_match(:'m');
select pg_temp.ok((select sum(coins) from wallets) = 1000 and (select pot from online_matches where id = :'m') = 0, 'refunded exactly once');
select pg_temp.ok(not has_function_privilege('authenticated','ready_match(uuid)','execute')
  and not has_function_privilege('authenticated','refund_match(uuid)','execute'), 'money functions closed to players');
