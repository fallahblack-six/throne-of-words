-- Local throwaway database only, after 0001, 0003, 0004; run from the folder holding fa.json and en.json.
\set ON_ERROR_STOP on
\set en `cat en.json`
\set fa `cat fa.json`
select load_words('en', :'en'::jsonb), load_words('fa', :'fa'::jsonb);
insert into auth.users values ('00000000-0000-0000-0000-00000000000c'),('00000000-0000-0000-0000-00000000000d');
create or replace function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c is not true then raise exception 'FAIL %', label; end if; raise notice 'PASS %', label; end $$;
create or replace function pg_temp.u(x text) returns void language sql as $$
  select set_config('test.uid', '00000000-0000-0000-0000-00000000000' || x, false) $$;
create or replace function pg_temp.start(r int) returns uuid language plpgsql as $$
declare id uuid; begin
  perform pg_temp.u('c'); perform find_match(r,'en'); perform pg_temp.u('d'); id := (find_match(r,'en')->>'match_id')::uuid;
  perform ready_match(id); perform pg_temp.u('c'); perform ready_match(id); return id; end $$;
create or replace function pg_temp.answer(i uuid) returns jsonb language sql as $$
  select play_match(i, (select word from words w where w.lang=m.lang and w.category=m.category and w.letter=m.letter limit 1), m.card_no)
  from online_matches m where m.id = i $$;
select pg_temp.start(1) as m \gset
select pg_temp.ok((play_match(:'m','zzzz',1)->>'accepted')::boolean = false, 'wrong word scores nothing');
select pg_temp.answer(:'m') from generate_series(1,4);
update online_matches set deadline = now() - interval '1 second' where id = :'m';
select pg_temp.ok(play_match(:'m')->>'status' = 'active', 'expired card does not count');
select pg_temp.ok(pg_temp.answer(:'m')->>'result' = 'win', 'five correct answers end room 1');
select play_match(:'m');
select pg_temp.ok((select coins=600 and cups=5 from wallets where player_id::text like '%c') and (select coins=400 and cups=0 from wallets where player_id::text like '%d'), 'prize and cups paid once');
update wallets set coins = 4000, cups = 10;
select pg_temp.start(3) as t \gset
update online_matches set ends_at = now() - interval '1 second' where id = :'t';
select play_match(:'t');
do $$ declare i uuid := (select id from online_matches where status='active'); n int; begin
  for n in 1..3 loop update online_matches set deadline = now() - interval '1 second' where id = i; perform play_match(i); end loop; end $$;
select pg_temp.ok((select status='finished' and winner is null from online_matches where id=:'t') and (select sum(coins)=8000 and sum(cups)=20 from wallets where player_id in (select p1 from online_matches union select p2 from online_matches) and player_id::text ~ '[cd]$'), 'tie after extra cards is a draw with refund');
select pg_temp.start(1) as l \gset
select pg_temp.ok(play_match(:'l', p_leave => true)->>'result' = 'loss', 'leaving loses');
