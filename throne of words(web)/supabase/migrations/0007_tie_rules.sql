-- Tie rules per room. Replaces one function; entry, prize, cups and timers are unchanged. Safe to run again.
begin;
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
  if m.extra = 0 then
    -- Normal end: the room's correct-answer count, or the clock in the 1 minute room.
    if coalesce(m.s1 + m.s2 >= target, clock_timestamp() >= m.ends_at) then
      if lead is not null then return end_match(m, lead); end if;
      m.extra := 1; return next_card(m);
    end if;
  elsif done then
    -- Rooms 4 and 5: one final card, first correct answer wins. Rooms 1-3: two cards, then one more.
    if m.room in (4, 5) or (m.extra = 2 and lead is not null) or m.extra >= 3 then return end_match(m, lead); end if;
    m.extra := m.extra + 1;
  end if;
  if done then return next_card(m); end if;
  return m;
end $$;
commit;
