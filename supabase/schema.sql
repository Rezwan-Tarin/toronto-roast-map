-- Toronto Roast Map schema. Paste into Supabase SQL editor and run once.
-- Fixes vs. the plan: vote_count/owner/timestamp can't be spoofed on insert, search_path
-- pinned on security definer functions, max 5 takes per user, votes private.

create table if not exists takes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id),
  body text not null check (char_length(body) between 1 and 140),
  category text not null default 'other'
    check (category in ('transit','housing','food','weather','sports','other')),
  lat double precision not null check (lat between 43.4 and 44.0),
  lng double precision not null check (lng between -79.8 and -79.0),
  photo_url text,
  vote_count int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists votes (
  take_id uuid references takes(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id),
  primary key (take_id, user_id)
);

-- Vote counter: maintained server-side only.
create or replace function bump_votes() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update takes set vote_count = vote_count + 1 where id = new.take_id;
  elsif tg_op = 'DELETE' then
    update takes set vote_count = greatest(vote_count - 1, 0) where id = old.take_id;
  end if;
  return null;
end $$;

drop trigger if exists votes_bump on votes;
create trigger votes_bump after insert or delete on votes
for each row execute function bump_votes();

-- New takes: server sets owner + timestamp, forces vote_count = 0, caps at 5 per user.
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

drop trigger if exists takes_guard on takes;
create trigger takes_guard before insert on takes
for each row execute function guard_take();

-- RLS
alter table takes enable row level security;
alter table votes enable row level security;

drop policy if exists "read takes" on takes;
drop policy if exists "insert own take" on takes;
drop policy if exists "read votes" on votes;
drop policy if exists "read own votes" on votes;
drop policy if exists "insert own vote" on votes;
drop policy if exists "delete own vote" on votes;

create policy "read takes" on takes for select using (true);
create policy "insert own take" on takes for insert to authenticated
  with check (auth.uid() = user_id);
-- votes are private: totals are public via takes.vote_count
create policy "read own votes" on votes for select to authenticated
  using (auth.uid() = user_id);
create policy "insert own vote" on votes for insert to authenticated
  with check (auth.uid() = user_id);
create policy "delete own vote" on votes for delete to authenticated
  using (auth.uid() = user_id);

-- Table privileges (newer projects don't auto-grant to API roles). RLS still applies on top.
grant usage on schema public to anon, authenticated;
grant select on takes to anon, authenticated;
grant select on votes to authenticated;
grant insert on takes to authenticated;
grant insert, delete on votes to authenticated;

-- Realtime
do $$ begin
  alter publication supabase_realtime add table takes;
exception when duplicate_object then null;
end $$;
