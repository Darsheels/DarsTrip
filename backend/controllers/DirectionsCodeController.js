import {
  MAX_ROUTE_POINTS,
  buildRoute,
} from "../services/DirectionsCodeService.js";
import { isValidPoint } from "../utils/validation.js";

// The route is start + waypoints + (end, or the start again for a round trip),
// and Mapbox accepts at most MAX_ROUTE_POINTS of those.
const MAX_WAYPOINTS = MAX_ROUTE_POINTS - 2;

export async function getRoute(req, res) {
  const { start, end, waypoints, roundTrip } = req.body ?? {};

  if (!isValidPoint(start)) {
    return res.status(400).json({
      error: "start needs numeric latitude (-90 to 90) and longitude (-180 to 180)",
    });
  }

  // `end` is optional: when present the trip is one-way to that point.
  if (end != null && !isValidPoint(end)) {
    return res.status(400).json({ error: "Invalid end coordinates" });
  }

  if (!Array.isArray(waypoints) || waypoints.length === 0) {
    return res.status(400).json({ error: "At least one waypoint is required" });
  }

  if (waypoints.length > MAX_WAYPOINTS) {
    return res
      .status(400)
      .json({ error: `At most ${MAX_WAYPOINTS} waypoints are allowed` });
  }

  if (!waypoints.every(isValidPoint)) {
    return res.status(400).json({
      error: "Every waypoint needs numeric latitude and longitude",
    });
  }

  if (roundTrip !== undefined && typeof roundTrip !== "boolean") {
    return res.status(400).json({ error: "roundTrip must be a boolean" });
  }

  try {
    const route = await buildRoute({
      start,
      end: end ?? undefined,
      waypoints,
      roundTrip,
    });

    if (!route) {
      return res.status(404).json({ error: "No drivable route found between these points" });
    }

    return res.status(200).json(route);
  } catch (err) {
    console.error("Directions error:", err.message);
    return res.status(502).json({ error: "Directions service unavailable" });
  }
}
