import { findTripPlaces } from "../services/PlacesCodeService.js";
import { resolveSearchParams , resolveInterestCategories } from "../utils/TripMapping.js";

export async function getNearbyPlaces(req, res) {
  const { latitude, longitude, routeType, tripLength, interests } = req.query;

  if (!latitude || !longitude || !routeType) {
    return res.status(400).json({
      error: "Missing required query params: latitude, longitude, routeType",
    });
  }

  const { category, radiusMeters } = resolveSearchParams({
    routeType,
    tripLength,
  });
  const interestList = interests
    ? interests.split(",").map((s) => s.trim())
    : [];
  const interestCategories = resolveInterestCategories(interestList);

  try {
    const places = await findTripPlaces({
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      primaryCategory: category,
      interestCategories,
      radiusMeters,
    });

    if (places.length === 0) {
      return res.status(404).json({
        error:
          "No matching stops found within range. Try a longer trip length or a different route type.",
      });
    }

    return res.status(200).json({ category, interests: interestList, places });
  } catch (err) {
    console.error("Places error:", err.message);
    return res.status(502).json({ error: "Places service unavailable" });
  }
}