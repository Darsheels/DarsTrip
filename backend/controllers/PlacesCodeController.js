import { findNearbyPlaces } from "../services/PlacesCodeService.js";
import { resolveSearchParams } from "../utils/TripMapping.js";

export async function getNearbyPlaces(req, res) {
  const { latitude, longitude, routeType, tripLength } = req.query;

  if (!latitude || !longitude || !routeType) {
    return res.status(400).json({
      error: "Missing required query params: latitude, longitude, routeType",
    });
  }

  const { category, radiusMeters } = resolveSearchParams({
    routeType,
    tripLength,
  });

  try {
    const places = await findNearbyPlaces({
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      category,
      radiusMeters,
    });

    return res.status(200).json({ category, places });
  } catch (err) {
    console.error("Places error:", err.message);
    return res.status(502).json({ error: "Places service unavailable" });
  }
}
