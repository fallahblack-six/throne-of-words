-- Profile shows likes and dislikes received instead of cups. Requires 0009. Safe to run again.
begin;
-- Profile numbers: finished ONLINE matches only. Offline games are never counted.
create or replace function public.my_online_stats() returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_signed_in'; end if;
  return (select jsonb_build_object(
    'likes', (select count(*) from match_reactions r join online_matches o on o.id = r.match_id
      where me in (o.p1, o.p2) and r.from_id <> me and r.liked),
    'dislikes', (select count(*) from match_reactions r join online_matches o on o.id = r.match_id
      where me in (o.p1, o.p2) and r.from_id <> me and not r.liked),
    'matches', count(*), 'wins', count(*) filter (where winner = me),
    'losses', count(*) filter (where winner is not null and winner <> me),
    'words', coalesce(sum(case when p1 = me then s1 else s2 end), 0))
    from online_matches where status = 'finished' and me in (p1, p2));
end $$;

commit;
