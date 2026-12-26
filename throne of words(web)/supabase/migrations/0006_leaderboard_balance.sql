-- Top players show the same cups as the top bar (losses subtracted). Replaces one function; safe to run again.
begin;
create or replace function public.leaderboard(p_since timestamptz)
returns table (is_me boolean, name text, player_code text, cups int, rank int)
language sql stable security definer set search_path = public, pg_temp as $$
  with t as (
      select player_id, cups as total from wallets where p_since is null
      union all
      select player_id, sum(cups_delta)::int from transactions where p_since is not null and created_at >= p_since group by player_id),
    r as (select player_id, total, rank() over (order by total desc)::int as place from t where total > 0)
  select r.player_id = auth.uid(), p.name, p.player_code, r.total, r.place
    from r join profiles p on p.id = r.player_id
   where r.place <= 50 or r.player_id = auth.uid() order by r.place, p.player_code $$;
revoke execute on function public.leaderboard(timestamptz) from public, anon;
grant execute on function public.leaderboard(timestamptz) to authenticated;
commit;
