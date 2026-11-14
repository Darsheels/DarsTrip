import db from "../db.js";
import { buildTitle } from "../utils/TripTitle.js";
import { getDurationMinutes } from "../utils/TripValidation.js";

// Saved trips are anonymous, so cap how many one session can store.
export const MAX_TRIPS_PER_SESSION = 50;

// Everything except route_json, so lists stay small.
const SUMMARY_COLUMNS = `
  id,
  title,
  start_label AS "startLabel",
  end_label AS "endLabel",
  route_type AS "routeType",
  trip_length AS "tripLength",
  interests,
  distance_miles AS "distanceMiles",
  duration_minutes AS "durationMinutes",
  stop_count AS "stopCount",
  created_at AS "createdAt"
`;

// Returns the saved trip's summary, or null when the session is at its cap.
//
// A single INSERT ... WHERE count < cap is not enough on its own: under
// Postgres's default READ COMMITTED isolation, two concurrent statements can
// both count 49 rows and both insert. So the save runs in a transaction that
// first takes a per-session advisory lock; the lock is released automatically
// at COMMIT/ROLLBACK, and saves from other sessions are unaffected.
export async function saveTrip(sessionId, route) {
  const trip = route.trip ?? {};
  const client = await db.getClient();

  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1::text))", [
      sessionId,
    ]);

    const { rows } = await client.query(
      `INSERT INTO trips (
         session_id, title, start_label, end_label, route_type, trip_length,
         interests, distance_miles, duration_minutes, stop_count, route_json
       )
       SELECT
         $1::text, $2::text, $3::text, $4::text, $5::text, $6::text,
         $7::text[], $8::float8, $9::int, $10::int, $11::jsonb
       WHERE (SELECT count(*) FROM trips WHERE session_id = $1::text) < $12::int
       RETURNING ${SUMMARY_COLUMNS}`,
      [
        sessionId,
        buildTitle(route),
        route.start.label || "Unknown start",
        route.end ? route.end.label || "Unknown destination" : null,
        trip.routeType ?? null,
        trip.tripLength ?? null,
        trip.interests ?? [],
        route.distanceMiles,
        getDurationMinutes(route),
        route.stops.length,
        JSON.stringify(route),
        MAX_TRIPS_PER_SESSION,
      ],
    );

    await client.query("COMMIT");
    return rows[0] ?? null;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

export function listTrips(sessionId, { limit = 50, offset = 0 } = {}) {
  return db.all(
    `SELECT ${SUMMARY_COLUMNS}
     FROM trips
     WHERE session_id = $1
     ORDER BY created_at DESC
     LIMIT $2 OFFSET $3`,
    [sessionId, limit, offset],
  );
}

// The summary plus `route`: the full object the frontend can hand straight to
// TripView. Null when the trip doesn't exist or belongs to another session.
export async function getTrip(sessionId, id) {
  const rows = await db.all(
    `SELECT ${SUMMARY_COLUMNS}, route_json AS route
     FROM trips
     WHERE id = $1 AND session_id = $2`,
    [id, sessionId],
  );

  return rows[0] ?? null;
}

export async function deleteTrip(sessionId, id) {
  const result = await db.query(
    "DELETE FROM trips WHERE id = $1 AND session_id = $2",
    [id, sessionId],
  );

  return result.rowCount > 0;
}
