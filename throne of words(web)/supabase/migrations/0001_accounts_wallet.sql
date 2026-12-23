-- Accounts, profiles, wallet and ledger. Run once in Supabase > SQL Editor. Safe to run again.
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  player_code text not null unique,
  name text check (name is null or (char_length(name) between 3 and 16 and name !~ '[<>]')),
  avatar text check (avatar is null or char_length(avatar) <= 40),
  created_at timestamptz not null default now());
create table if not exists public.wallets (
  player_id uuid primary key references public.profiles on delete cascade,
  coins int not null default 500 check (coins >= 0),
  diamonds int not null default 0 check (diamonds >= 0),
  cups int not null default 0 check (cups >= 0));
create table if not exists public.transactions (
  id bigint generated always as identity primary key,
  player_id uuid not null references public.profiles on delete cascade,
  tx_key text not null check (char_length(tx_key) between 1 and 100),
  coins_delta int not null default 0, diamonds_delta int not null default 0, cups_delta int not null default 0,
  reason text not null, created_at timestamptz not null default now(),
  unique (player_id, tx_key));
create table if not exists public.reward_state (
  player_id uuid primary key references public.profiles on delete cascade,
  free_claimed_at timestamptz, daily_claimed_on date, daily_count int not null default 0);

alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.transactions enable row level security;
alter table public.reward_state enable row level security;
revoke all on public.profiles, public.wallets, public.transactions, public.reward_state from anon, authenticated;
grant select on public.profiles, public.wallets, public.transactions, public.reward_state to authenticated;
grant update (name, avatar) on public.profiles to authenticated;
drop policy if exists own_profile_read on public.profiles;
create policy own_profile_read on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists own_profile_edit on public.profiles;
create policy own_profile_edit on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists own_wallet on public.wallets;
create policy own_wallet on public.wallets for select to authenticated using (player_id = auth.uid());
drop policy if exists own_tx on public.transactions;
create policy own_tx on public.transactions for select to authenticated using (player_id = auth.uid());
drop policy if exists own_state on public.reward_state;
create policy own_state on public.reward_state for select to authenticated using (player_id = auth.uid());

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare code text;
begin
  loop
    code := (10000000 + floor(random() * 90000000))::int::text;
    exit when not exists (select 1 from profiles where player_code = code);
  end loop;
  insert into profiles (id, player_code) values (new.id, code);
  insert into wallets (player_id) values (new.id);
  insert into reward_state (player_id) values (new.id);
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Internal only: the single place a balance changes. Clients cannot call it.
create or replace function public.apply_tx(p uuid, k text, c int, d int, why text) returns public.wallets
language plpgsql security definer set search_path = public as $$
declare w wallets;
begin
  insert into transactions (player_id, tx_key, coins_delta, diamonds_delta, reason) values (p, k, c, d, why);
  update wallets set coins = coins + c, diamonds = diamonds + d where player_id = p returning * into w;
  return w;
end $$;

-- Amounts and limits are decided here, never by the browser.
create or replace function public.claim_free_coins() returns public.wallets language plpgsql security definer set search_path = public as $$
begin
  update reward_state set free_claimed_at = now()
   where player_id = auth.uid() and (free_claimed_at is null or free_claimed_at <= now() - interval '30 minutes');
  if not found then raise exception 'not_ready'; end if;
  return apply_tx(auth.uid(), 'free:' || extract(epoch from clock_timestamp()), 50, 0, 'free_coins');
end $$;
create or replace function public.claim_daily_reward() returns public.wallets language plpgsql security definer set search_path = public as $$
declare today date := (now() at time zone 'Asia/Tehran')::date; n int;
begin
  update reward_state set daily_claimed_on = today, daily_count = daily_count + 1
   where player_id = auth.uid() and daily_claimed_on is distinct from today returning daily_count into n;
  if not found then raise exception 'already_claimed'; end if;
  n := (n - 1) % 7 + 1;
  return apply_tx(auth.uid(), 'daily:' || today,
    (array[50,0,75,0,100,0,150])[n], (array[0,1,0,1,0,2,3])[n], 'daily_reward');
end $$;
create or replace function public.pay_offline_entry(p_key text) returns public.wallets language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  return apply_tx(auth.uid(), 'offline:' || p_key, -100, 0, 'offline_entry_fee');
end $$;

revoke execute on function public.apply_tx(uuid,text,int,int,text), public.handle_new_user(),
  public.claim_free_coins(), public.claim_daily_reward(), public.pay_offline_entry(text) from public, anon, authenticated;
grant execute on function public.claim_free_coins(), public.claim_daily_reward(), public.pay_offline_entry(text) to authenticated;
