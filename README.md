# DarsTrip

Plan your road trip, skip the overwhelm. Pick a starting city (and optionally a
destination), a route type, a trip length and some interests, and DarsTrip
builds a drivable route with stops along the way: shown on a map, as an
itinerary, and as a Google Maps link. Trips can be saved to "My trips".

- **Frontend:** React 19 + Vite, Mapbox GL JS
- **Backend:** Express 5 (in `backend/`), Mapbox Geocoding / Search / Directions
- **Database:** PostgreSQL (saved trips)

## Getting started

Requires Node `^20.19` or `>=22.12` and a PostgreSQL database.

```bash
npm install

cp .env.example .env                    # frontend settings
cp backend/.env.example backend/.env    # backend settings
# ...then fill in your Mapbox tokens and database connection (see below)

npm run db:migrate    # create the tables
npm run server:dev    # API on http://localhost:5000 (restarts on changes)
npm run dev           # frontend on http://localhost:5173
```

## Configuration

Frontend (`.env`, bundled into the browser build):

| Variable | Purpose |
| --- | --- |
| `VITE_MAPBOX_TOKEN` | Public Mapbox token for the map. Restrict it to your site's URLs in the Mapbox dashboard. |
| `VITE_API_URL` | Backend URL. Defaults to `http://localhost:5000`. |

Backend (`backend/.env`, never exposed to the browser):

| Variable | Purpose |
| --- | --- |
| `MAPBOX_ACCESS_TOKEN` | Server-side Mapbox token (geocoding, places, directions). |
| `DB_URL` or `DB_HOST` / `DB_PORT` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | PostgreSQL connection. |
| `DB_SSL`, `DB_CA_CERT`, `DB_SSL_ALLOW_UNAUTHORIZED` | Database TLS. On in production; the server certificate is verified unless you opt out. |
| `PORT` | Defaults to `5000`. |
| `CORS_ORIGIN` | Comma-separated frontend origins allowed to call the API. Unset allows any origin: set it in production. |
| `TRUST_PROXY` | Reverse-proxy hops in front of the server (usually `1`) so rate limiting sees real client IPs. |
| `TRIP_RETENTION_DAYS` | Age after which `npm run db:purge` deletes saved trips (default `90`). |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server. |
| `npm run server` / `npm run server:dev` | Start the API / start it with auto-restart. |
| `npm run build` / `npm run preview` | Production build / preview it. |
| `npm run lint` | Lint with Oxlint. |
| `npm test` | Run the unit tests (`tests/`, Node's built-in runner). |
| `npm run db:migrate` | Apply pending SQL migrations in `backend/db/migrations/`. |
| `npm run db:check` | Check the database connection. |
| `npm run db:purge` | Delete saved trips older than `TRIP_RETENTION_DAYS`. Run it on a schedule. |
| `npm run maps:check-categories` | Verify the Mapbox category ids in `backend/utils/TripMapping.js` against Mapbox's live list. |

## How it works

1. The form geocodes the start (and optional destination) via `/API/geocode`.
2. `/API/places` searches Mapbox for stops matching the route type and
   interests: around the start for a round trip, or along the start → end line
   for a one-way trip.
3. `/API/directions` orders the stops and asks Mapbox for the drive.
4. The trip view shows the result; `/API/trips` saves it.

Saved trips belong to an anonymous session id the browser generates and sends
in `X-Session-ID`; there are no accounts yet, so trips live on one browser only.

## Project layout

```
backend/
  controllers/  request validation and responses
  services/     Mapbox calls and database queries
  routes/       Express routers
  middleware/   session id, rate limiting, security headers
  utils/        pure helpers (geometry, validation, category mapping)
  db/           migrations and maintenance scripts
src/
  components/   React components
  utils/        formatting and link helpers
tests/          unit tests
```
