-- Only a trip's owner can add people to it. The original policy also let anyone
-- add themselves to any trip, which exposed its bookings, expenses and journal.
-- Safe to re-run, and safe on databases created from the updated 0001_init.sql.
begin;
drop policy if exists "Owners add members, people add themselves" on public.trip_members;
drop policy if exists "Owners add members" on public.trip_members;
create policy "Owners add members" on public.trip_members for insert to authenticated with check (public.owns_trip(trip_id));
commit;
