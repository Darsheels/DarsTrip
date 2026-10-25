import { findTripPlaces } from "../services/PlacesCodeService.js";
import { resolveSearchParams , resolveInterestCategories } from "../utils/TripMapping.js";

export async function getNearbyPlaces(req, res) {
  const {
    latitude,
    longitude,
    endLatitude,
    endLongitude,
    routeType,
    tripLength,
    interests,
  } = req.query;

  if (!latitude || !longitude || !routeType) {
    return res.status(400).json({
      error: "Missing required query params: latitude, longitude, routeType",
    });
  }

  // endLatitude/endLongitude are optional, but only valid as a pair.
  const hasEnd = endLatitude !== undefined || endLongitude !== undefined;
  const parsedEndLat = hasEnd ? parseFloat(endLatitude) : undefined;
  const parsedEndLng = hasEnd ? parseFloat(endLongitude) : undefined;

  if (hasEnd && (!Number.isFinite(parsedEndLat) || !Number.isFinite(parsedEndLng))) {
    return res.status(400).json({
      error: "endLatitude and endLongitude must both be valid numbers",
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
      endLatitude: parsedEndLat,
      endLongitude: parsedEndLng,
      primaryCategory: category,
      interestCategories,
      radiusMeters,
    });

    if (places.length === 0) {
      return res.status(404).json({
        error:
          hasEnd
            ? "No matching stops found along this route. Try a different route type or interests."
            : "No matching stops found within range. Try a longer trip length or a different route type.",
      });
    }

    return res.status(200).json({ category, interests: interestList, places });
  } catch (err) {
    console.error("Places error:", err.message);
    return res.status(502).json({ error: "Places service unavailable" });
  }
}