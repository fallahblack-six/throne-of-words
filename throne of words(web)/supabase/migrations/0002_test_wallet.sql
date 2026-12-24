-- TEST VERSION ONLY. The phone decides the amounts (within limits), so it can be cheated.
-- Before release: drop function public.test_wallet_tx(text,int,int,text);
create or replace function public.test_wallet_tx(p_key text, p_coins int, p_diamonds int, p_reason text) returns public.wallets
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if p_coins > 15000 or p_diamonds > 10 then raise exception 'over_limit'; end if;
  return apply_tx(auth.uid(), 'test:' || p_key, p_coins, p_diamonds, 0, p_reason);
end $$;
revoke execute on function public.test_wallet_tx(text,int,int,text) from public, anon, authenticated, service_role;
grant execute on function public.test_wallet_tx(text,int,int,text) to authenticated;
