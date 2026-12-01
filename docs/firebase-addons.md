# Firebase Add-ons (Supabase stays as the primary backend)

This change adds **only** the Firebase features that complement the
existing Supabase setup. Nothing about Supabase — auth, database,
realtime, storage — is removed or changed. A full Firebase migration
remains a possible future step (see the migration plan), but it is
**not** part of this change.

## What was added

| Firebase feature | What it gives the site | Where |
|---|---|---|
| **Cloud Messaging (FCM)** | Push notifications when the site/tab is closed — e.g. "Hisham replied!" — on top of the existing Supabase Realtime in-app notifications | `src/lib/firebase/messaging.ts`, `public/firebase-messaging-sw.js`, `src/components/firebase/EnablePushButton.tsx`, `src/app/api/push/register/route.ts`, `push_tokens_setup.sql` |
| **Analytics** | Usage insight beyond Vercel Analytics: screens, events (use `logFirebaseEvent(...)`) | `src/lib/firebase/client.ts` |
| **Remote Config** | Change behaviour without a redeploy: announcement banner, feed/chat kill-switches, daily-wisdom toggle | `src/lib/firebase/remote-config.ts`, `remoteconfig.template.json`, `firebase.json` |
| **Performance / future** | Firebase Performance Monitoring can be enabled later from the same app instance (`getFirebaseApp()`) | — |

All Firebase code is **env-gated**: if the `NEXT_PUBLIC_FIREBASE_*`
variables are not set, every helper returns null and the site behaves
exactly as before. This makes the change safe to merge before the
Firebase project even exists.

## Setup (one time, ~15 minutes)

1. **Create the Firebase project** — [Firebase Console](https://console.firebase.google.com),
   signed in as **hisham.assunnahfoundation@gmail.com**, project name
   `talk-with-hisham`, **Spark (free) plan — do not enable Blaze.**
   (Spark is enough: this add-on uses no Cloud Functions and no
   Firebase Storage.)
2. **Register a Web app** in the project and copy its config into the
   Vercel project's environment variables (and `.env.local` locally):
   `NEXT_PUBLIC_FIREBASE_API_KEY`, `..._AUTH_DOMAIN`, `..._PROJECT_ID`,
   `..._STORAGE_BUCKET`, `..._MESSAGING_SENDER_ID`, `..._APP_ID`,
   `..._MEASUREMENT_ID` (also enable **Google Analytics** for the project).
3. **Enable Cloud Messaging** → Project settings → Cloud Messaging →
   generate a **Web Push certificate (VAPID key)** → set
   `NEXT_PUBLIC_FIREBASE_VAPID_KEY`.
4. **Fill in `public/firebase-messaging-sw.js`** — replace the
   `REPLACE_WITH_...` values with the same public web-app config.
   (They are public identifiers, not secrets.)
5. **Create the token table** — run `push_tokens_setup.sql` once in
   the Supabase SQL Editor.
6. **Remote Config** — in the Firebase Console, create the parameters
   from `remoteconfig.template.json` (or `firebase deploy --only remoteconfig`
   with the Firebase CLI), then publish.
7. **Place the opt-in button** — add `<EnablePushButton />` from
   `src/components/firebase/EnablePushButton.tsx` to the Settings page
   (browsers require a user gesture for the permission prompt, so push
   is never auto-requested).
8. Redeploy on Vercel.

## Sending a push (server side, later step)

Tokens live in the Supabase `push_tokens` table. To notify a user,
a server route reads their tokens with the Supabase service-role key
and sends via the **Firebase Admin SDK** (`firebase-admin`, service
account JSON kept only in Vercel server env). A natural trigger is
the existing admin-reply flow: after an admin saves a reply to a
private message, call the notify route. The sending route IS included (`src/app/api/push/send/route.ts`,
with `src/lib/firebase/admin.ts`): it verifies the caller is the
admin (Supabase session + `ADMIN_EMAIL` server env), reads the
recipient's tokens with the service-role client, sends via FCM,
and deletes dead tokens. It answers 501 until the Firebase Admin
env (`FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`,
`FIREBASE_ADMIN_PRIVATE_KEY`) is configured, so merging it changes
nothing in production by itself. The Settings page also now mounts
`<EnablePushButton />` in a Notifications section.

## Service-worker note

The PWA worker (`/sw.js`, scope `/`) is untouched. FCM registers its
own worker (`/firebase-messaging-sw.js`) under the
`/firebase-cloud-messaging-push-scope` scope, so the two never clash.

## SECURITY note (pre-existing, fixed in this PR for the template)

`.env.example` previously contained real-looking values for Supabase,
Resend, Sentry and Upstash. This PR replaces them with placeholders.
**The old values must still be treated as exposed and rotated** in
each provider's dashboard — editing the file does not un-leak them.
