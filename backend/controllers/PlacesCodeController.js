import { findTripPlaces } from "../services/PlacesCodeService.js";
import {
  resolveSearchParams,
  resolveInterestCategories,
} from "../utils/TripMapping.js";
import {
  isValidLatitude,
  isValidLongitude,
  parseCoordinate,
} from "../utils/validation.js";

const MAX_INTERESTS = 20;

// Query params are strings, but a repeated param (?interests=a&interests=b)
// arrives as an array. Accept both, and ignore anything that isn't text.
function parseInterests(value) {
  return []
    .concat(value ?? [])
    .filter((item) => typeof item === "string")
    .flatMap((item) => item.split(","))
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, MAX_INTERESTS);
}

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

  const parsedLat = parseCoordinate(latitude);
  const parsedLng = parseCoordinate(longitude);
  if (!isValidLatitude(parsedLat) || !isValidLongitude(parsedLng)) {
    return res.status(400).json({
      error:
        "latitude (-90 to 90) and longitude (-180 to 180) must be valid numbers",
    });
  }

  if (typeof routeType !== "string") {
    return res.status(400).json({ error: "routeType must be a single value" });
  }
  if (tripLength !== undefined && typeof tripLength !== "string") {
    return res.status(400).json({ error: "tripLength must be a single value" });
  }

  // endLatitude/endLongitude are optional, but only valid as a pair.
  const hasEnd = endLatitude !== undefined || endLongitude !== undefined;
  const parsedEndLat = hasEnd ? parseCoordinate(endLatitude) : undefined;
  const parsedEndLng = hasEnd ? parseCoordinate(endLongitude) : undefined;

  if (hasEnd && (!isValidLatitude(parsedEndLat) || !isValidLongitude(parsedEndLng))) {
    return res.status(400).json({
      error: "endLatitude and endLongitude must both be valid coordinates",
    });
  }

  const { category, radiusMeters } = resolveSearchParams({
    routeType,
    tripLength,
  });
  const interestList = parseInterests(interests);
  const interestCategories = resolveInterestCategories(interestList);

  try {
    const { places, failedSearches } = await findTripPlaces({
      latitude: parsedLat,
      longitude: parsedLng,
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

    // `failedSearches` lists any searches Mapbox rejected (e.g. an unknown
    // category id), so a thin result list can be told apart from a bad search.
    return res
      .status(200)
      .json({ category, interests: interestList, places, failedSearches });
  } catch (err) {
    console.error("Places error:", err.message);
    return res.status(502).json({ error: "Places service unavailable" });
  }
}
