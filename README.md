# Creedok

Live at https://creedok.netlify.app. Renames Strava activities that still have their default name ("Morning Run", "Lunch Ride"…) to a Creed lyric. Activities you name yourself are left alone, unless you tick **Creed lyrics on everything** when you connect.

## How it works

1. An athlete clicks **Connect with Strava** (`/api/auth/start` → Strava OAuth → `/api/auth/callback`), optionally ticking **Creed lyrics on everything**. Their tokens and that choice (`keep_other_names`) go into a Postgres `athletes` table, and they land on `/connected`, which says whether they're new or updated their setting. To change the setting, they connect again.
2. Strava sends every new activity to `/api/webhook/<STRAVA_VERIFY_TOKEN>`. If the name is a Strava default, Creedok takes the next line of the athlete's current song from [`src/names.ts`](src/names.ts) and updates the activity. Once they've had every line of that song, they move on to a different song at random.
3. With **Creed lyrics on everything** on, any other name is moved to the top of the description and replaced with a lyric too, both on upload and when the title changes later (another app or the athlete renaming it). Titles that are already lyrics are skipped, so Creedok's own rename doesn't loop.
4. When an athlete revokes Creedok in Strava, the webhook deletes their row.

**Add the songs to `src/names.ts` yourself**, one entry per song, and add new ones to the end only (each athlete's song is saved as its position in the list). While the list is empty, nothing gets renamed.

## Setup

1. **Strava app** (strava.com/settings/api): set *Authorization Callback Domain* to your site's domain (`localhost` for dev).
2. **Database:** create a Postgres database (Neon works with the bundled driver) and run `schema.sql`. It's safe to run again on an existing database; the `alter table` lines at the end add newer columns.
3. **Env vars:** copy `.env.example` to `.env.local` for dev, and set the same vars in Netlify for prod.
4. **Deploy** to Netlify (the `netlify.toml` is ready), then create the webhook subscription once:

```bash
curl -X POST https://www.strava.com/api/v3/push_subscriptions \
  -F client_id=$STRAVA_CLIENT_ID -F client_secret=$STRAVA_CLIENT_SECRET \
  -F callback_url="https://YOUR-SITE/api/webhook/$STRAVA_VERIFY_TOKEN" -F verify_token=$STRAVA_VERIFY_TOKEN
```

## Dev

```bash
npm install
npm run dev
npm test
```

Webhooks need a public URL, so test them against the deployed site (or a tunnel).
