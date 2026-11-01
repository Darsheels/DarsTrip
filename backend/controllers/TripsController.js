import {
  MAX_TRIPS_PER_SESSION,
  deleteTrip as removeTrip,
  getTrip as findTrip,
  listTrips as findTrips,
  saveTrip,
} from "../services/TripsService.js";
import { validateRoute } from "../utils/TripValidation.js";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const MAX_PAGE_SIZE = 100;

// Query params arrive as strings; fall back to `fallback` for anything that
// isn't a whole number inside [min, max].
function toInt(value, { fallback, min, max }) {
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export async function createTrip(req, res) {
  const problem = validateRoute(req.body);
  if (problem) return res.status(400).json({ error: problem });

  try {
    const trip = await saveTrip(req.sessionId, req.body);

    if (!trip) {
      return res.status(409).json({
        error: `You can save up to ${MAX_TRIPS_PER_SESSION} trips. Delete one to save another.`,
      });
    }

    return res.status(201).json(trip);
  } catch (err) {
    console.error("Save trip error:", err.message);
    return res.status(500).json({ error: "Trips service unavailable" });
  }
}

export async function listTrips(req, res) {
  const limit = toInt(req.query.limit, { fallback: 50, min: 1, max: MAX_PAGE_SIZE });
  const offset = toInt(req.query.offset, { fallback: 0, min: 0, max: Number.MAX_SAFE_INTEGER });

  try {
    const trips = await findTrips(req.sessionId, { limit, offset });
    return res.status(200).json(trips);
  } catch (err) {
    console.error("List trips error:", err.message);
    return res.status(500).json({ error: "Trips service unavailable" });
  }
}

export async function getTrip(req, res) {
  const { id } = req.params;
  if (!UUID_PATTERN.test(id)) {
    return res.status(400).json({ error: "Trip id must be a UUID" });
  }

  try {
    const trip = await findTrip(req.sessionId, id);
    if (!trip) return res.status(404).json({ error: "Trip not found" });

    return res.status(200).json(trip);
  } catch (err) {
    console.error("Get trip error:", err.message);
    return res.status(500).json({ error: "Trips service unavailable" });
  }
}

export async function deleteTrip(req, res) {
  const { id } = req.params;
  if (!UUID_PATTERN.test(id)) {
    return res.status(400).json({ error: "Trip id must be a UUID" });
  }

  try {
    const deleted = await removeTrip(req.sessionId, id);
    if (!deleted) return res.status(404).json({ error: "Trip not found" });

    return res.status(204).end();
  } catch (err) {
    console.error("Delete trip error:", err.message);
    return res.status(500).json({ error: "Trips service unavailable" });
  }
}
