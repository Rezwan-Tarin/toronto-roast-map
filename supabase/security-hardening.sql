-- Security hardening for an existing Toronto Roast Map project.
-- Safe to run more than once. Paste into the Supabase SQL editor and run.

-- 1. Votes are private: you can only see your own votes.
--    Before: anyone could download every (take_id, user_id) pair, i.e. who agreed with what.
--    Vote totals stay public through takes.vote_count.
drop policy if exists "read votes" on votes;
drop policy if exists "read own votes" on votes;
create policy "read own votes" on votes for select to authenticated
  using (auth.uid() = user_id);
revoke select on votes from anon;

-- 2. New takes: the server decides who wrote it and when.
--    - user_id is forced to the caller, so the "max 5" error can no longer be used
--      to probe other users' accounts, and spoofing is impossible even without RLS.
--    - created_at is forced to now(), so nobody can backdate a take to win leaderboard ties.
--    - an advisory lock per user stops parallel inserts from slipping past the 5-take cap.
create or replace function guard_take() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first.';
  end if;
  new.user_id := auth.uid();
  new.created_at := now();
  new.vote_count := 0;
  new.photo_url := null;
  perform pg_advisory_xact_lock(hashtext(new.user_id::text));
  if (select count(*) from takes where user_id = new.user_id) >= 5 then
    raise exception 'Max 5 takes per person. Go vote instead.';
  end if;
  return new;
end $$;
