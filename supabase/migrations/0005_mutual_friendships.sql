-- Accepting a friend request makes the friendship work both ways.
-- Run after 0004. Safe to re-run, and safe on databases created from the updated 0001_init.sql.
begin;
drop policy if exists "Recipients answer friend requests" on public.friendships;

-- Friendships are stored once per direction. Accepting a request makes it mutual;
-- there is no update policy, so this function is the only way to accept.
create unique index if not exists friendships_pair on public.friendships (user_id, friend_id);

create or replace function public.accept_friend_request(request_id text) returns boolean
language plpgsql security definer set search_path = public as $$
declare sender text;
begin
  update friendships set status = 'accepted', created_at = now()
    where id = request_id and friend_id = public.me() and user_id <> friend_id and status = 'pending'
    returning user_id into sender;
  if sender is null then return false; end if;
  insert into friendships (id, user_id, friend_id, status, created_at)
    values ('fr_' || replace(gen_random_uuid()::text, '-', ''), public.me(), sender, 'accepted', now())
    on conflict (user_id, friend_id) do update set status = 'accepted', created_at = now();
  return true;
end $$;

-- Ending a friendship removes the other direction too.
create or replace function public.end_friendship() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  delete from friendships where user_id = old.friend_id and friend_id = old.user_id and status = 'accepted';
  return null;
end $$;

create or replace trigger friendships_end after delete on public.friendships
  for each row when (old.status = 'accepted') execute function public.end_friendship();

grant execute on function public.accept_friend_request(text) to authenticated;
commit;
