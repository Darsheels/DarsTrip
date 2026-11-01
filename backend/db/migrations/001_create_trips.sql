-- Saved road trips. There are no accounts yet, so a trip belongs to the
-- anonymous session id the browser sends in the X-Session-ID header.
--
-- The summary columns exist so the "my trips" list can be served without
-- loading route_json, which holds the full route geometry and can be large.
CREATE TABLE trips (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id       TEXT NOT NULL,
  title            TEXT NOT NULL,
  start_label      TEXT NOT NULL,
  end_label        TEXT,
  route_type       TEXT,
  trip_length      TEXT,
  interests        TEXT[] NOT NULL DEFAULT '{}',
  distance_miles   DOUBLE PRECISION NOT NULL,
  duration_minutes INTEGER NOT NULL,
  stop_count       INTEGER NOT NULL,
  route_json       JSONB NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX trips_session_created_idx ON trips (session_id, created_at DESC);
