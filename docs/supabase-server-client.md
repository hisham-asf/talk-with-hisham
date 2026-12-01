# Supabase server-side clients — why they were added

**Assessment (asked for on 2026-12-01): yes, the app needed these.**
Until this change the repo had exactly one Supabase file —
`src/lib/supabase/client.ts`, a browser client. Everything else
worked around that gap. This PR adds the three standard server
pieces from the official `@supabase/ssr` pattern (already a
dependency — no new package was needed for these files):

| File | What it does |
|---|---|
| `src/lib/supabase/server.ts` | User-scoped client for Server Components, Route Handlers and Server Actions. Reads the session from cookies, so **RLS applies exactly as in the browser**. |
| `src/lib/supabase/middleware.ts` + `src/middleware.ts` | Refreshes the session cookie on every request. Without it, server-side sessions silently expire because only the browser was refreshing them. Passes requests through untouched if Supabase is unreachable (e.g. the project is paused), and **blocks/redirects nothing**. |
| `src/lib/supabase/admin.ts` | Service-role client that bypasses RLS. Server-only, throws if `SUPABASE_SERVICE_ROLE_KEY` is missing. For cross-user jobs only — after the caller has been verified as an admin with the regular server client. |

## What this unlocks

1. **Secure API routes** — routes like `/api/push/register` and the
   future FCM send route can verify *who* is calling on the server
   instead of trusting the browser.
2. **FCM sending** — the send route must read a *recipient's* rows
   in `push_tokens`; that is a legitimate admin-client job.
3. **Server-rendered, personalised pages** — Server Components can
   load profile/feed data as the signed-in user, with RLS enforced,
   instead of fetching everything client-side after load.
4. **A foundation for App Check / rate-limit enforcement** and for
   fixing the `/api/send-email` open-relay pattern properly:
   verify the session server-side, then send.

## What it does NOT change

- No existing query, table, RLS policy or page was modified.
- The browser client is untouched and remains the right tool for
  realtime subscriptions and interactive components.
- The admin client is not used by any existing route yet; it is
  infrastructure for the FCM send route, added now so that route
  does not have to invent an unsafe pattern later.

## Setup

Add to Vercel server env (and `.env.local`, never to the repo):

```
SUPABASE_SERVICE_ROLE_KEY=<from Supabase Dashboard → Project Settings → API>
```

Rotate this key together with the others in the Step 0 security
cleanup (see docs/firebase-addons.md) — treat the old one as exposed
if it was ever shared alongside the values that were in
`.env.example`.
