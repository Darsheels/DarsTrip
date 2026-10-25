import { buildRoute } from "../services/DirectonsCodeService.js";

export async function getRoute(req, res) {
  const { start, end, waypoints, roundTrip } = req.body;

  if (!start?.latitude || !start?.longitude) {
    return res.status(400).json({ error: "Missing start coordinates" });
  }

  // `end` is optional: when present the trip is one-way to that point.
  if (end && (!Number.isFinite(end.latitude) || !Number.isFinite(end.longitude))) {
    return res.status(400).json({ error: "Invalid end coordinates" });
  }

  if (!Array.isArray(waypoints) || waypoints.length === 0) {
    return res.status(400).json({ error: "At least one waypoint is required" });
  }

  try {
    const route = await buildRoute({ start, end, waypoints, roundTrip });

    if (!route) {
      return res.status(404).json({ error: "No drivable route found between these points" });
    }

    return res.status(200).json(route);
  } catch (err) {
    console.error("Directions error:", err.message);
    return res.status(502).json({ error: "Directions service unavailable" });
  }
}