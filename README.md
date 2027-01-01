# Stride — Running Dashboard

**Stride** is a **multilingual (French, English, Spanish)** sports dashboard designed to track your running week from **Garmin Connect**.  
Without a Garmin key configured, the app automatically starts in **demo mode** with realistic, deterministic data.

---

## Features

- **3-Language Interface**: French, English, Spanish (configurable in **Settings** or via the compact selector in the top bar). All text, dates, number formats, and demo data are translated; the choice is saved in the browser.
- **Multi-Period Dashboard**: Switch between **Week / Month / Year** with time navigation.
  - **Week view**: distance covered, progress toward weekly goal, comparison with previous week, 7-day pace, 8-week trend, and heart-rate zones.
  - **Month view**: distance, time, pace, and HR for the month with comparison to previous month, day-by-day pace, progress toward monthly goal, breakdown by run type, and heart-rate zones.
  - **Year view**: complete annual summary (distance, time, pace, HR), month-by-month pace, progress toward annual goal, run types, and heart-rate zones.
- **Personal Records (`/records`)**: best performances on **1 km, 5 km, 10 km, half-marathon, and marathon**, extracted from the fastest continuous segment of each run, with **estimated world ranking** ("Top X%"), level (Elite, Very Advanced, Advanced, Confirmed, Intermediate, Recreational, Beginner), position gauge, next tier target, and detailed methodology. Distances not yet run show their unlock progress.
- **My Runs**: complete list with search, filters by run type (*Endurance, Interval, Tempo, Long Run, Recovery, Trail*), sorting, and toggle **List / Map**.
- **Run Detail Page**:
  - key metrics (distance, duration, avg pace, avg/max HR, elevation, calories, cadence, training load),
  - interactive **Leaflet** map (dark Esri Dark Gray Canvas basemap, pace-colored route, start/end markers, recenter & fullscreen),
  - interactive **HR / Pace / Elevation / Cadence** charts,
  - kilometer splits,
  - time per HR zone (Z1–Z5),
  - running dynamics, weather, notes, perceived effort, favorites, and **GPX export**.
- **Monthly Calendar**: month-by-month view of completed runs and planned sessions, day detail panel, and link to the week dashboard.
- **Settings & Help**: interface language, weekly goal editing, first name/profile, JSON preferences export, reset, Garmin connection guide (Personal API) and FAQ.
- **Demo / Auto-Garmin**: clear indicator of active data source and automatic fallback to demo on error or missing data.

---

## Quick Start

### Prerequisites

- **Node.js 20+** (recommended: 22 or 24)
- **npm**

### Install & Run

```bash
npm install
npm run dev
```

Two servers start in parallel:

- **Web UI (Vite)**: http://localhost:5173
- **Local API (Express)**: http://localhost:8787

No key required to try Stride: demo mode activates automatically.

---

## Garmin Connection (Optional)

Stride uses the **Garmin Connect Personal API** with a **single personal API key** — no partner developer account needed. The key is read **only by the Express server** (`server/`) and is never exposed to the browser.

### 1. Generate Your Personal API Key

1. Log in to **Garmin Connect** on the web.
2. Open **Profile & Account → Settings → Personal API Key**.
3. Generate a key and **copy it immediately**: it is shown only once. A valid key **starts with `GCDC_`** and contains letters, digits, dots, and hyphens (no spaces or quotes in `.env`).
4. Choose its validity (30, 90, 180, or 365 days); at expiration, generate a new key.

> **401 token error?** If `POST …/personal-api-key/token` returns `401`, Garmin rejected the key: verify it matches the `GCDC_…` format (not another token), isn't expired or revoked, then generate a new key. Some accounts experience a temporary Garmin-side issue (see Garmin developer forums). Stride now surfaces the error in the UI (Sync button + Settings page) instead of silently falling back to demo.

### 2. Configure the Server

```bash
cp .env.example .env
```

Then edit `.env`:

```bash
GARMIN_PERSONAL_API_KEY=your_personal_key
```

Restart `npm run dev` (or `npm start` in production). The server exchanges the key for a **24 h Bearer token**, caches it in memory, and renews it automatically (including on `401` responses). No token is stored on disk or sent to the browser.

> **Legacy option**: if you're a Garmin Connect Developer Program partner, the four **Garmin Health API** OAuth 1.0a credentials (`GARMIN_CLIENT_ID`, `GARMIN_CLIENT_SECRET`, `GARMIN_ACCESS_TOKEN`, `GARMIN_ACCESS_TOKEN_SECRET`) are still supported when no personal key is set. If both are configured, the personal key takes priority.

### Environment Variables

| Variable | Required | Default | Description |
| --- | :---: | --- | --- |
| `GARMIN_PERSONAL_API_KEY` | Yes* | — | Garmin Connect Personal API key (alias: `GARMIN_API_KEY`) |
| `GARMIN_CLIENT_ID` | No | — | OAuth 1.0a consumer key (legacy Garmin Health API) |
| `GARMIN_CLIENT_SECRET` | No | — | OAuth 1.0a consumer secret |
| `GARMIN_ACCESS_TOKEN` | No | — | User's OAuth 1.0a access token |
| `GARMIN_ACCESS_TOKEN_SECRET` | No | — | OAuth 1.0a access token secret |
| `GARMIN_PERSONAL_API_BASE_URL` | No | `https://personal.connectapi.garmin.com` | Personal API base URL |
| `GARMIN_API_BASE_URL` | No | `https://apis.garmin.com` | Legacy Garmin Health API base URL |
| `GARMIN_MAX_HR` | No | `190` | Reference max HR for zones (120–230) |
| `GARMIN_DAYS` | No | `90` | History window in days (1–365) |
| `GARMIN_MAX_ACTIVITIES` | No | `80` | Max runs returned (1–300) |
| `GARMIN_DETAIL_LIMIT` | No | `40` | Max recent runs enriched with detailed summary + FIT file |
| `GARMIN_DEMO` | No | — | Set to `1` or `true` to force demo mode |
| `API_PORT` | No | `8787` | Express server listen port |

*\* Required only to enable real Garmin mode (or four OAuth 1.0a keys as alternative). If no key is present, Stride automatically falls back to demo data.*

### What the Personal API Returns

- **Activity list**: `GET /activitylist-service/activities/search/activities` (paginated by 100, filtered to running activities, within `GARMIN_DAYS` window).
- **Recent run details**: `GET /activity-service/activity/{id}` for detailed summary (duration, HR, cadence, temperature, etc.), then `GET /download-service/files/activity/{id}` to download the ZIP containing the original FIT file. Stride extracts and parses the FIT file server-side (no external dependency) to get streams (HR, pace, elevation, cadence), GPS route, and kilometer splits. Limited to `GARMIN_DETAIL_LIMIT` most recent runs, with 4 parallel requests; on failure, the run remains available with summary data.
- **HR zones**: `hrTimeInZone_1..5` from summary, otherwise reconstructed from streams.
- Missing fields (gear, detailed weather, readiness) remain empty and are hidden in the UI. Splits are reconstructed from streams; without streams, the detail page shows summary metrics.

### Known Limits

- Garmin Personal API is a personal API: available data depends on the account and services enabled by Garmin. GPS trace and lap details may be partial or absent depending on activities.
- Garmin activities are cached **5 minutes in memory** server-side; personal Bearer tokens are valid **24 h** and auto-renewed.
- User preferences (language, goal, first name, favorites, runs view) are stored locally in the browser (`localStorage`).
- World rankings on records are **indicative estimates** calculated from amateur runner performance benchmarks (all ages/genders); they are not official rankings.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts Express API and Vite dev server in parallel |
| `npm run build` | Type-checks TypeScript then compiles frontend to `dist/` |
| `npm run typecheck` | Type-checks TypeScript without emitting files |
| `npm test` | Runs **Vitest** suite (demo data, weekly/monthly/yearly stats, records & world percentiles, formatting, i18n, Garmin Personal API / Health API adapters) |
| `npm start` | Runs Express server in production (serves `dist/` as well) |

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, React Router 7, Recharts, Leaflet, lucide-react, date-fns, custom i18n (FR/EN/ES, no external dependency)
- **Backend**: Express 5, dotenv, Garmin Connect Personal API key + 24 h Bearer token, OAuth 1.0a HMAC-SHA1 for legacy Health API (`server/garmin.mjs`)
- **Tests**: Vitest