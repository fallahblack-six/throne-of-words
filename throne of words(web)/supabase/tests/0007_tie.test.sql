-- Local only, same database as 0004_match.test.sql, after 0007.
\set ON_ERROR_STOP on
create or replace function pg_temp.ok(c boolean, label text) returns void language plpgsql as $$
begin if c is not true then raise exception 'FAIL %', label; end if; raise notice 'PASS %', label; end $$;
create or replace function pg_temp.u(x text) returns void language sql as $$
  select set_config('test.uid', '00000000-0000-0000-0000-00000000000' || x, false) $$;
create or replace function pg_temp.tied(r int) returns uuid language plpgsql as $$
declare v uuid; t int := case r when 1 then 5 when 2 then 7 when 4 then 11 when 5 then 13 end; begin
  update online_matches set status = 'cancelled' where status in ('found','active'); delete from match_queue;
  update wallets set coins = 200000, cups = 10;
  perform pg_temp.u('c'); perform find_match(r,'en'); perform pg_temp.u('d'); v := (find_match(r,'en')->>'match_id')::uuid;
  perform ready_match(v); perform pg_temp.u('c'); perform ready_match(v);
  if r = 3 then update online_matches set ends_at = now() - interval '1 second' where online_matches.id = v;
  else update online_matches set s1 = (t+1)/2, s2 = (t+1)/2 where online_matches.id = v; end if;
  perform play_match(v); return v; end $$;
create or replace function pg_temp.expire(i uuid) returns text language plpgsql as $$
begin update online_matches set deadline = now() - interval '1 second' where id = i; return play_match(i)->>'status'; end $$;
create or replace function pg_temp.answer(i uuid) returns jsonb language sql as $$
  select play_match(i, (select word from words w where w.lang=m.lang and w.category=m.category and w.letter=m.letter limit 1), m.card_no)
  from online_matches m where m.id = i $$;
create or replace function pg_temp.money(i uuid) returns int language sql as $$
  select count(*)::int from transactions where tx_key like 'match:' || i || ':%' $$;
do $$ declare r int; i uuid; begin
  foreach r in array array[1,2,3] loop
    i := pg_temp.tied(r);
    perform pg_temp.ok(pg_temp.expire(i) = 'active' and pg_temp.expire(i) = 'active', 'room '||r||': two extra cards then a third');
    perform pg_temp.expire(i);
    perform pg_temp.ok((select status = 'finished' from online_matches where id = i) and (select winner is null from online_matches where id = i)
      and (select bool_and(cups = 10 and coins = 200000) from wallets where player_id::text ~ '[cd]$'), 'room '||r||': final draw, fees back, cups unchanged');
    perform play_match(i);
    perform pg_temp.ok(pg_temp.money(i) = 4, 'room '||r||': settled once');
  end loop;
  foreach r in array array[4,5] loop
    i := pg_temp.tied(r);
    perform pg_temp.ok(pg_temp.answer(i)->>'result' = 'win', 'room '||r||': first correct answer on the final card wins');
    perform pg_temp.u('d'); perform pg_temp.ok(pg_temp.answer(i)->>'result' = 'loss' and pg_temp.money(i) = 4, 'room '||r||': late answer changes nothing'); perform pg_temp.u('c');
    i := pg_temp.tied(r);
    perform pg_temp.expire(i);
    perform pg_temp.ok((select status = 'finished' from online_matches where id = i) and (select winner is null from online_matches where id = i), 'room '||r||': unanswered final card is a draw');
  end loop;
  i := pg_temp.tied(1);
  perform pg_temp.answer(i);
  perform pg_temp.ok((select status = 'active' from online_matches where id = i), 'lead after first extra card: second still played');
  perform pg_temp.expire(i);
  perform pg_temp.ok((select status = 'finished' from online_matches where id = i) and (select winner is not null from online_matches where id = i), 'winner after two extra cards');
end $$;
