-- Online stage 3: words, cards, scoring, timers, prize and cups. Requires 0001 and 0003. Safe to run again.
-- Test values: 22 s per card; a player silent for 30 s loses.
begin;
create extension if not exists http with schema extensions;
create table if not exists public.words (lang text, category text, letter text, word text, primary key (lang, category, word));
alter table public.words enable row level security;
revoke all on public.words from anon, authenticated;
alter table public.match_queue add column if not exists lang text not null default 'fa';
alter table public.online_matches
  add column if not exists lang text not null default 'fa', add column if not exists s1 int not null default 0,
  add column if not exists s2 int not null default 0, add column if not exists card_no int not null default 0,
  add column if not exists letter text, add column if not exists category text,
  add column if not exists deadline timestamptz, add column if not exists ends_at timestamptz,
  add column if not exists extra int not null default 0, add column if not exists winner uuid,
  add column if not exists last_word text, add column if not exists last_by uuid,
  add column if not exists seen1 timestamptz, add column if not exists seen2 timestamptz;

create or replace function public.load_words(p_lang text, doc jsonb) returns int
language sql security definer set search_path = public, pg_temp as $$
  insert into words select p_lang, e->>'category_id',
      case e->>'initial_letter' when 'ا' then 'آ' else upper(e->>'initial_letter') end, e->>'normalized'
    from jsonb_array_elements(doc->'entries') e
    where e->>'status' in ('curated_candidate','reassigned','needs_subcategory_review')
    on conflict do nothing;
  select count(*)::int from words where lang = p_lang $$;

create or replace function public.next_card(m public.online_matches) returns public.online_matches
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  select letter, category into m.letter, m.category from
    (select letter, category from words where lang = m.lang group by letter, category having count(*) >= 3) c
    where (letter, category) is distinct from (m.letter, m.category) order by random() limit 1;
  if m.letter is null then raise exception 'no_words'; end if;
  m.card_no := m.card_no + 1; m.deadline := clock_timestamp() + interval '22 seconds';
  return m;
end $$;

-- The only place a match ends: prize and cups, once. winner null = draw, fees returned.
create or replace function public.end_match(m public.online_matches, w uuid) returns public.online_matches
language plpgsql security definer set search_path = public, pg_temp as $$
declare x uuid;
begin
  if m.status <> 'active' then return m; end if;
  foreach x in array array[least(m.p1, m.p2), greatest(m.p1, m.p2)] loop
    if w is null then perform apply_tx(x, 'match:'||m.id||':refund', m.pot/2, 0, 0, 'online_draw');
    elsif x = w then perform apply_tx(x, 'match:'||m.id||':prize', m.pot, 0, 5, 'online_win');
    else perform apply_tx(x, 'match:'||m.id||':loss', 0, 0, -3, 'online_loss'); end if;
  end loop;
  m.status := 'finished'; m.winner := w; m.pot := 0;
  return m;
end $$;

-- Moves a locked match forward: absent player, finished count, timed room, expired card.
create or replace function public.advance(m public.online_matches, scored boolean) returns public.online_matches
language plpgsql security definer set search_path = public, pg_temp as $$
declare target int; lead uuid; gone1 boolean; gone2 boolean; done boolean := scored or clock_timestamp() >= m.deadline;
begin
  if m.status <> 'active' then return m; end if;
  gone1 := m.seen1 < clock_timestamp() - interval '30 seconds'; gone2 := m.seen2 < clock_timestamp() - interval '30 seconds';
  if gone1 and gone2 then
    perform refund_match(m.id); m.status := 'refunded'; m.pot := 0; return m;
  elsif gone1 or gone2 then return end_match(m, case when gone1 then m.p2 else m.p1 end); end if;
  lead := case when m.s1 > m.s2 then m.p1 when m.s2 > m.s1 then m.p2 end;
  target := case m.room when 1 then 5 when 2 then 7 when 4 then 11 when 5 then 13 end;
  if target is not null then
    if m.s1 + m.s2 >= target then return end_match(m, lead); end if;
  elsif clock_timestamp() >= m.ends_at then
    -- 1 minute room: tie -> two extra cards, then one more, then draw.
    if m.extra = 0 and lead is not null then return end_match(m, lead); end if;
    if m.extra = 0 then m.extra := 1; return next_card(m); end if;
    if done then
      if (m.extra = 2 and lead is not null) or m.extra >= 3 then return end_match(m, lead); end if;
      m.extra := m.extra + 1;
    end if;
  end if;
  if done then return next_card(m); end if;
  return m;
end $$;

create or replace function public.match_view(m public.online_matches, me uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('match_id', m.id, 'room', m.room, 'status', m.status, 'lang', m.lang,
    'opponent', jsonb_build_object('name', p.name, 'avatar', p.avatar, 'player_code', p.player_code),
    'mine', case when me = m.p1 then m.s1 else m.s2 end, 'theirs', case when me = m.p1 then m.s2 else m.s1 end,
    'card_no', m.card_no, 'letter', m.letter, 'category', m.category,
    'card_left', greatest(0, ceil(extract(epoch from m.deadline - clock_timestamp()))),
    'match_left', greatest(0, ceil(extract(epoch from m.ends_at - clock_timestamp()))),
    'last_word', m.last_word, 'last_mine', m.last_by = me,
    'result', case when m.status <> 'finished' then null when m.winner is null then 'draw' when m.winner = me then 'win' else 'loss' end)
  from profiles p where p.id = case when me = m.p1 then m.p2 else m.p1 end $$;

create or replace function public.save_match(m public.online_matches) returns void
language sql security definer set search_path = public, pg_temp as $$
  update online_matches set status=m.status, s1=m.s1, s2=m.s2, card_no=m.card_no, letter=m.letter, category=m.category,
    deadline=m.deadline, extra=m.extra, winner=m.winner, pot=m.pot, last_word=m.last_word, last_by=m.last_by,
    seen1=m.seen1, seen2=m.seen2 where id = m.id $$;

-- Polled every second. p_word null = just look; p_leave = give up.
create or replace function public.play_match(p_match uuid, p_word text default null, p_card int default null, p_leave boolean default false)
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid(); m online_matches; n text; ok boolean := false;
begin
  select * into m from online_matches where id = p_match and me in (p1, p2) for update;
  if not found then raise exception 'no_match'; end if;
  if m.status = 'active' then
    if me = m.p1 then m.seen1 := clock_timestamp(); else m.seen2 := clock_timestamp(); end if;
    if p_leave then m := end_match(m, case when me = m.p1 then m.p2 else m.p1 end);
    else
      m := advance(m, false);
      if m.status = 'active' and p_word is not null and p_card = m.card_no then
        n := regexp_replace(btrim(translate(lower(normalize(p_word, NFC)), 'يك'||chr(8204)||'ـ', 'یک ')), '\s+', ' ', 'g');
        ok := exists (select 1 from words where lang = m.lang and category = m.category and letter = m.letter and translate(word, 'آ', 'ا') = translate(n, 'آ', 'ا'));
        if ok then
          if me = m.p1 then m.s1 := m.s1 + 1; else m.s2 := m.s2 + 1; end if;
          m.last_word := n; m.last_by := me;
          m := advance(m, true);
        end if;
      end if;
    end if;
    perform save_match(m);
  end if;
  return match_view(m, me) || jsonb_build_object('accepted', ok);
end $$;

-- Both ready: both fees into the pot, clocks start, first card.
create or replace function public.ready_match(p_match uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid(); m online_matches; price int;
begin
  select * into m from online_matches where id = p_match and me in (p1, p2) for update;
  if not found then raise exception 'no_match'; end if;
  if m.status <> 'found' then return match_view(m, me); end if;
  update online_matches set p1_ready = p1_ready or me = p1, p2_ready = p2_ready or me = p2 where id = m.id returning * into m;
  if m.p1_ready and m.p2_ready then
    select fee into price from online_rooms where room = m.room;
    perform apply_tx(x, 'match:'||m.id||':entry', -price, 0, 0, 'online_entry')
      from unnest(array[least(m.p1, m.p2), greatest(m.p1, m.p2)]) as x;
    m.status := 'active'; m.pot := price * 2; m.seen1 := clock_timestamp(); m.seen2 := m.seen1;
    m := next_card(m);
    update online_matches set ends_at = case when room = 3 then clock_timestamp() + interval '60 seconds' end where id = m.id;
    perform save_match(m);
    select * into m from online_matches where id = m.id;
  end if;
  return match_view(m, me);
end $$;

drop function if exists public.find_match(int);
create or replace function public.find_match(p_room int, p_lang text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid(); price int; m online_matches; other uuid;
begin
  if me is null then raise exception 'not_signed_in'; end if;
  select fee into price from online_rooms where room = p_room;
  if not found or p_lang is null or p_lang not in ('fa','en') then raise exception 'no_room'; end if;
  perform pg_advisory_xact_lock(hashtext('tow.matchmaking'));
  update online_matches set status = 'cancelled' where status = 'found' and created_at < now() - interval '60 seconds';
  select * into m from online_matches where status in ('found','active') and me in (p1, p2) limit 1 for update;
  if found then
    m := advance(m, false); perform save_match(m); -- an abandoned match gets settled here
    if m.status in ('found','active') then return match_view(m, me); end if;
  end if;
  if coalesce((select coins from wallets where player_id = me), 0) < price then
    delete from match_queue where player_id = me; raise exception 'insufficient_funds'; end if;
  insert into match_queue (player_id, room, lang) values (me, p_room, p_lang)
    on conflict (player_id) do update set room = excluded.room, lang = excluded.lang, seen_at = now();
  select q.player_id into other from match_queue q join wallets w on w.player_id = q.player_id
   where q.room = p_room and q.lang = p_lang and q.player_id <> me and q.seen_at > now() - interval '15 seconds' and w.coins >= price
   order by q.joined_at limit 1;
  if other is null then return jsonb_build_object('status', 'searching'); end if;
  delete from match_queue where player_id in (me, other);
  insert into online_matches (room, lang, p1, p2) values (p_room, p_lang, other, me) returning * into m;
  return match_view(m, me);
end $$;

revoke execute on function public.load_words(text,jsonb), public.next_card(public.online_matches), public.end_match(public.online_matches,uuid),
  public.advance(public.online_matches,boolean), public.match_view(public.online_matches,uuid), public.save_match(public.online_matches),
  public.play_match(uuid,text,int,boolean), public.ready_match(uuid), public.find_match(int,text) from public, anon, authenticated, service_role;
grant execute on function public.play_match(uuid,text,int,boolean), public.ready_match(uuid), public.find_match(int,text) to authenticated;

-- Fill the server word bank from the game's own files.
select public.load_words(l, (extensions.http_get('https://raw.githubusercontent.com/fallahblack-six/throne-of-words/main/throne%20of%20words%28web%29/data/vocabulary/'||l||'.json')).content::jsonb) as words_loaded
  from unnest(array['fa','en']) l;
commit;
