-- A friendship only counts once the other person accepts it. The original policy
-- let anyone mark themselves as someone's accepted friend and see their trips.
-- Safe to re-run, and safe on databases created from the updated 0001_init.sql.
begin;
drop policy if exists "Manage your own friendships" on public.friendships;
drop policy if exists "Send friend requests" on public.friendships;
drop policy if exists "Recipients answer friend requests" on public.friendships;
drop policy if exists "Either person ends a friendship" on public.friendships;
create policy "Send friend requests" on public.friendships for insert to authenticated with check (user_id = public.me() and status = 'pending');
create policy "Recipients answer friend requests" on public.friendships for update to authenticated using (friend_id = public.me()) with check (friend_id = public.me());
create policy "Either person ends a friendship" on public.friendships for delete to authenticated using (user_id = public.me() or friend_id = public.me());
commit;
