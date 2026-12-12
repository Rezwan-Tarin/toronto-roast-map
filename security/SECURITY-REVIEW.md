# Toronto Roast Map: security review and pen test

Date: 2026-12-11 · Branch: `security-hardening` · Scope: app code, Supabase backend (live project), summary API

## Summary

No critical or high-severity issues. The database (the real attack surface) held up against 26 of 27 live attack checks. Four medium/low issues were found and fixed on this branch; two need one action each from you (marked **YOU**).

| # | Finding | Severity | Status |
|---|---|---|---|
| 1 | Anyone can download every vote with its voter ID (who agreed with what) | Medium | Fixed in SQL. **YOU: run `supabase/security-hardening.sql`** |
| 2 | Summary API is public with no rate limit; with an Anthropic key set, anyone could loop it and run up the bill | Medium | Fixed (cache + rate limit + same-site check + output caps) |
| 3 | Roast text goes straight into the AI prompt, so a roast could try to steer what the big screen says | Medium | Fixed (roasts fenced off as data, instructions hardened, output length capped) |
| 4 | No browser security headers (clickjacking, content injection, HTTPS enforcement) | Medium | Fixed (CSP, X-Frame-Options, HSTS, nosniff, Referrer/Permissions policy) |
| 5 | Insert trigger trusted the client's `user_id`/`created_at`; "max 5" error leaked whether another user was at their limit; parallel inserts could pass 5 | Low | Fixed in SQL (server sets owner + time, per-user lock). **YOU: same SQL file** |
| 6 | Supabase error text returned to the browser | Low | Fixed (generic message, details logged server-side) |
| 7 | Unlimited anonymous accounts → one person can vote many times / post more than 5 | Medium (design) | Not fixable in code alone. See recommendations |
| 8 | No content moderation on a public big screen | Medium (event risk) | See recommendations |
| 9 | Email sign-up is enabled in Supabase but the app never uses it | Low | **YOU: disable** (see recommendations) |

## Live pen test results (Supabase backend)

Run with `node security/pentest.cjs` from this folder. Non-destructive: every write is expected to be rejected, except one vote that is immediately removed.

Passed (blocked as it should be):
- Database schema listing hidden (401); unknown tables 404; no storage buckets; GraphQL disabled
- Not signed in: cannot post or vote
- Cannot post as another user, outside Toronto, over 140 chars, empty, or with an invalid category
- Cannot edit or delete anyone's roast, change vote counts, vote as someone else, edit or delete others' votes
- Cannot call the internal trigger functions
- Double voting blocked; vote counter stayed exact (14 → 15 → 14)

Failed:
- Votes table readable by anyone, including voter IDs → fixed by the SQL file

## Static review

- `npm audit`: 0 vulnerabilities (prod and dev)
- No secrets in code or git history. The only key in the code is the Supabase **publishable** key, which is designed to be public; the database rules protect the data
- No unsafe HTML: React escapes all roast text; the one inline script is a fixed theme snippet with no user input
- External links use `rel="noopener noreferrer"`
- Only harmless files in `/public` (icons, map worker)

## Not tested (blocked in this environment)

Direct HTTP probes of `toronto-roast-map.netlify.app` (headers, exposed files) and of the local server were blocked by the environment's permission rules. The same checks were done by code review, and the production build was run locally with the new headers to confirm the map, tiles, live updates and summary all still work. **YOU:** after deploying, open the site, press F12 → Network → click the page → check the response headers include `content-security-policy` and `x-frame-options`.

## Recommendations (need your account access)

1. **Run `supabase/security-hardening.sql`** in the Supabase SQL editor. Safe to rerun; no data changes. Then run `node security/pentest.cjs`: expect 0 failures.
2. **Turn on CAPTCHA for sign-ins** (Supabase → Authentication → Attack Protection → Cloudflare Turnstile or hCaptcha). Stops scripts from minting thousands of anonymous accounts to stuff votes. Needs a small client change to pass the token; worth it if this runs again beyond one event.
3. **Lower the anonymous sign-in rate limit** (Authentication → Rate Limits). For a room-sized event, ~30/hour per IP is plenty.
4. **Disable the Email provider** (Authentication → Providers → Email) since the app only uses anonymous sign-in.
5. **Moderation during the event:** keep the Supabase Table Editor open on `takes`; deleting a row there removes it from every screen instantly (realtime). For future events, consider a `hidden` flag or a word filter in `guard_take()`.
6. **Accepted risk:** each roast row shows its author's random anonymous ID, so someone could tell that two roasts came from the same anonymous person. No names or emails are stored.
