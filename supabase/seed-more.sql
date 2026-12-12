-- 45 more roasts spread across Toronto so the map feels alive.
-- Run in the Supabase SQL editor. Re-run safe: replaces only the rows this file added ('seed2').
-- Leaves the original seed.sql rows and real user roasts alone.

alter table takes disable trigger takes_guard;

delete from takes where photo_url = 'seed2';

-- clean up test rows: the security test's "spoof" roast and the earlier manual test roast
delete from takes where id = '41e2785d-d6bb-4a20-8302-ed440cbf168b';
delete from takes where body = 'Test roast: Line 1 delay again. Shocking.';

insert into takes (user_id, body, category, lat, lng, vote_count, photo_url, created_at)
select (select id from auth.users order by created_at limit 1), body, category, lat, lng, votes, 'seed2',
       now() - (random() * interval '20 hours')
from (values
  -- transit
  ('Union Station renovation: now entering its third geological era.', 'transit', 43.6453, -79.3807, 9),
  ('The 504 King is a scenic tour, not a commute.', 'transit', 43.6440, -79.4020, 7),
  ('Finch West LRT: delayed so long it qualifies as a heritage site.', 'transit', 43.7640, -79.5000, 8),
  ('Bloor-Yonge at 8:45am is a contact sport.', 'transit', 43.6709, -79.3858, 10),
  ('Shuttle buses replacing subway this weekend. And every weekend.', 'transit', 43.6560, -79.4520, 6),
  ('Don Valley Parkway: Toronto''s longest parking lot.', 'transit', 43.6900, -79.3550, 9),
  ('401 at rush hour moves slower than the glaciers that carved it.', 'transit', 43.7250, -79.4500, 8),
  ('UP Express: 25 minutes to Pearson, 2 hours to get through it.', 'transit', 43.6777, -79.6248, 5),
  ('Signal problems at St George. Every. Single. Day.', 'transit', 43.6683, -79.3999, 4),
  ('Bike lane on Bloor is great until a delivery truck parks in it.', 'transit', 43.6655, -79.4110, 3),
  -- housing
  ('Liberty Village condos: 400 sq ft and a view of another condo.', 'housing', 43.6380, -79.4200, 8),
  ('Paying Parkdale rent for a basement in Etobicoke.', 'housing', 43.6400, -79.4370, 6),
  ('Landlord says the mould is "character".', 'housing', 43.6600, -79.3500, 7),
  ('Every new building on Yonge is called "The Something".', 'housing', 43.7060, -79.3980, 5),
  ('Bidding war on a parking spot in the Annex.', 'housing', 43.6700, -79.4050, 4),
  ('Moved to Mississauga for cheaper rent. It was not cheaper.', 'housing', 43.5890, -79.6440, 6),
  ('My rent has a better growth rate than my RRSP.', 'housing', 43.6532, -79.3832, 9),
  ('North York: where the cranes outnumber the residents.', 'housing', 43.7615, -79.4111, 3),
  -- food
  ('St Lawrence Market on Saturday is a full-body workout.', 'food', 43.6487, -79.3716, 5),
  ('Chinatown dim sum line is worth every minute.', 'food', 43.6529, -79.3980, 4),
  ('$22 for avocado toast on Ossington. I live here now, I guess.', 'food', 43.6480, -79.4200, 6),
  ('Best jerk chicken is on Eglinton West. No debate.', 'food', 43.6930, -79.4400, 7),
  ('Little India on Gerrard deserves way more hype.', 'food', 43.6720, -79.3230, 3),
  ('Koreatown fried chicken at 1am fixes everything.', 'food', 43.6640, -79.4170, 5),
  ('Markham food courts beat downtown restaurants and I''ll die on this hill.', 'food', 43.8500, -79.3300, 6),
  ('Beaches patio season lasts exactly one weekend.', 'food', 43.6680, -79.2970, 2),
  -- weather
  ('Toronto has two seasons: winter and construction.', 'weather', 43.6550, -79.3840, 11),
  ('Lake Shore wind will steal your soul and your umbrella.', 'weather', 43.6380, -79.3900, 7),
  ('Slush puddles at every crosswalk are an Olympic event.', 'weather', 43.6610, -79.3900, 5),
  ('The PATH exists because February is a crime.', 'weather', 43.6490, -79.3810, 6),
  ('Spring lasted 45 minutes on a Tuesday.', 'weather', 43.6800, -79.4100, 4),
  ('Humidex 42 and the streetcar AC is broken. Of course.', 'weather', 43.6510, -79.3600, 5),
  ('Scarborough Bluffs: the only place the wind is worth it.', 'weather', 43.7060, -79.2310, 3),
  -- sports
  ('Raptors 2019 was the last time this city was happy.', 'sports', 43.6435, -79.3791, 10),
  ('Jays tickets cost more than my rent. Almost.', 'sports', 43.6414, -79.3894, 7),
  ('TFC: we show up for the scarves, not the results.', 'sports', 43.6332, -79.4186, 4),
  ('Every Leafs playoff run ends in the first round and we act surprised.', 'sports', 43.6430, -79.3790, 9),
  ('Argos won the Grey Cup and nobody noticed.', 'sports', 43.6330, -79.4180, 5),
  ('Outdoor rink at Nathan Phillips: free, cold, perfect.', 'sports', 43.6525, -79.3835, 3),
  -- other
  ('Gardiner, DVP, and the Crosstown walk into a bar. It''s still under construction.', 'other', 43.6400, -79.3700, 8),
  ('Raccoons have the keys to the city. We just live here.', 'other', 43.6670, -79.3950, 12),
  ('Toronto Island ferry line is longer than the ferry ride.', 'other', 43.6400, -79.3760, 6),
  ('The CN Tower is the only thing in this city finished on time.', 'other', 43.6426, -79.3871, 9),
  ('Distillery District at Christmas: 10% market, 90% people.', 'other', 43.6503, -79.3596, 4),
  ('Honest Ed''s is gone and so is my sense of direction.', 'other', 43.6640, -79.4110, 5)
) as t(body, category, lat, lng, votes);

alter table takes enable trigger takes_guard;

select count(*) as total_roasts, sum(vote_count) as total_votes from takes;
