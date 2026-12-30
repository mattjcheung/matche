-- Saves "Mark as paid" on the Costs page.
-- Safe to re-run, and safe on databases created from the updated 0001_init.sql.
begin;
create table if not exists public.settlements (
  id text primary key,
  trip_id text references public.trips (id) on update cascade on delete cascade,
  from_user_id text references public.users (id) on update cascade on delete cascade,
  to_user_id text references public.users (id) on update cascade on delete cascade,
  amount_cents bigint,
  currency text,
  settled_at timestamptz
);
alter table public.settlements enable row level security;
drop policy if exists "Trip members read" on public.settlements;
drop policy if exists "Record payments you made or received" on public.settlements;
drop policy if exists "Undo payments you made or received" on public.settlements;
create policy "Trip members read" on public.settlements for select to authenticated using (public.is_trip_member(trip_id));
create policy "Record payments you made or received" on public.settlements for insert to authenticated with check (public.is_trip_member(trip_id) and public.me() in (from_user_id, to_user_id));
create policy "Undo payments you made or received" on public.settlements for delete to authenticated using (public.is_trip_member(trip_id) and public.me() in (from_user_id, to_user_id));
grant select, insert, update, delete on public.settlements to authenticated;
commit;
