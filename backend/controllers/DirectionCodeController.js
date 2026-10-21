import { buildRoute } from "../services/DirectonsCodeService.js";

export async function getRoute(req, res) {
  const { start, waypoints, roundTrip } = req.body;

  if (!start?.latitude || !start?.longitude) {
    return res.status(400).json({ error: "Missing start coordinates" });
  }

  if (!Array.isArray(waypoints) || waypoints.length === 0) {
    return res.status(400).json({ error: "At least one waypoint is required" });
  }

  try {
    const route = await buildRoute({ start, waypoints, roundTrip });

    if (!route) {
      return res.status(404).json({ error: "No drivable route found between these points" });
    }

    return res.status(200).json(route);
  } catch (err) {
    console.error("Directions error:", err.message);
    return res.status(502).json({ error: "Directions service unavailable" });
  }
}