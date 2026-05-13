# CommuteTracker Setup

## Step 1 — Neon (database)

1. Create account at https://neon.tech (free)
2. Create a new project → copy the **connection string** (looks like `postgresql://user:pass@host/db?sslmode=require`)
3. Copy `.env.local.example` → `.env.local` and paste it as `DATABASE_URL`

## Step 2 — Gmail App Password (email alerts)

1. Make sure 2-Step Verification is on: https://myaccount.google.com/security
2. Go to **App Passwords** → create one named "CommuteTracker"
3. Copy the 16-char password into `.env.local` as `GMAIL_APP_PASSWORD`
4. Set `GMAIL_USER=atjain02@gmail.com`

## Step 3 — ntfy.sh (push notifications)

1. Install the ntfy app on your phone: https://ntfy.sh (iOS + Android, free)
2. Pick a random hard-to-guess topic name, e.g. `commutetracker-aj7x2k`
3. Subscribe to that topic in the app
4. Add `NTFY_TOPIC=commutetracker-aj7x2k` to `.env.local`

## Step 4 — Run migrations

```bash
cd app
npm run db:migrate
```

This creates the 3 tables in Neon (watches, price_snapshots, alerts_sent).

## Step 5 — Start the server

```bash
npm run dev
```

The scheduler starts automatically on boot and runs every 4 hours.

## Step 6 — Verify everything works

```bash
# Check DB connection, active watches, last check time, channels
curl http://localhost:3000/api/status

# Send a test notification (email + push) to confirm channels work
curl -X POST "http://localhost:3000/api/notify/test?email=atjain02@gmail.com"
```

## Step 7 — Add your first watch

```bash
curl -X POST http://localhost:3000/api/watches \
  -H "Content-Type: application/json" \
  -d '{
    "origin": "EXT",
    "destination": "NYP",
    "travelDate": "2026-05-15",
    "targetPrice": 90,
    "notifyEmail": "atjain02@gmail.com"
  }'
```

## Step 8 — Trigger a manual check

```bash
# Check all watches right now (don't wait for the 4-hour cron)
curl -X POST http://localhost:3000/api/watches/check

# Check one specific watch
curl -X POST "http://localhost:3000/api/watches/check?id=1"
```

## Other useful commands

```bash
# List all watches
curl http://localhost:3000/api/watches

# Price history for watch #1
curl "http://localhost:3000/api/watches/history?watchId=1"

# Deactivate watch #1
curl -X DELETE http://localhost:3000/api/watches/1

# Drizzle Studio — browse DB in browser
npm run db:studio
```

## Deploy to Railway

1. Push repo to GitHub
2. New Railway project → Deploy from GitHub
3. Add all env vars from `.env.local` in the Railway dashboard
4. Railway auto-detects Next.js — start command is `npm run start`
5. The scheduler boots with the server automatically
