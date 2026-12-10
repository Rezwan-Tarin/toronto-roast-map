-- Seed 20 fake takes. Open the app once first (creates an anonymous user),
-- then run this in the SQL editor. Re-run safe: deletes previous seed takes.

alter table takes disable trigger takes_guard;

delete from takes where photo_url = 'seed';

insert into takes (user_id, body, category, lat, lng, vote_count, photo_url)
select (select id from auth.users order by created_at limit 1), body, category, lat, lng, votes, 'seed'
from (values
  ('Line 1 delay again. Shocking.', 'transit', 43.6453, -79.3806, 14),
  ('$2,400 for a closet with a window.', 'housing', 43.6487, -79.4010, 12),
  ('Nothing beats a peameal sandwich.', 'food', 43.6487, -79.3716, 9),
  ('It is December and I am still sweating on the subway.', 'transit', 43.6709, -79.3857, 11),
  ('Leafs hope is a renewable resource.', 'sports', 43.6435, -79.3791, 16),
  ('Kensington pigeons have more rent stability than me.', 'housing', 43.6547, -79.4005, 7),
  ('Scarborough RT is gone and so is my will to commute.', 'transit', 43.7731, -79.2578, 10),
  ('$9 coffee in Yorkville and they spelled my name wrong.', 'food', 43.6707, -79.3930, 6),
  ('High Park cherry blossoms: 4 days of joy, 361 days of waiting.', 'weather', 43.6465, -79.4637, 5),
  ('Danforth souvlaki > any brunch spot downtown. Fight me.', 'food', 43.6786, -79.3496, 8),
  ('Gardiner construction is a lifestyle now.', 'transit', 43.6380, -79.4000, 13),
  ('Rent went up again. Wages heard nothing.', 'housing', 43.6629, -79.3957, 15),
  ('Lake effect wind tunnel at Union. Lost a toque.', 'weather', 43.6452, -79.3806, 4),
  ('Raptors 2019 still carrying the whole city emotionally.', 'sports', 43.6435, -79.3791, 9),
  ('Queen streetcar: faster to walk, warmer to walk.', 'transit', 43.6505, -79.4040, 12),
  ('Bike lane on Bloor is great until it snows for 5 months.', 'weather', 43.6650, -79.4110, 6),
  ('Eglinton Crosstown opening date is a myth like Bigfoot.', 'transit', 43.7064, -79.3986, 17),
  ('Basement apartment, 6 ft ceiling, "cozy" per listing.', 'housing', 43.6900, -79.3400, 8),
  ('Patio season lasts 3 weeks and I will not waste one.', 'weather', 43.6532, -79.4206, 3),
  ('Jays fans already planning the parade. It is December.', 'sports', 43.6414, -79.3894, 5)
) as t(body, category, lat, lng, votes);

alter table takes enable trigger takes_guard;
