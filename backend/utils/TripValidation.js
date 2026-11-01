const MAX_STOPS = 25;
const MAX_INTERESTS = 20;

const isFiniteNumber = (value) =>
  typeof value === "number" && Number.isFinite(value);

const isPoint = (point) =>
  Boolean(point) &&
  isFiniteNumber(point.latitude) &&
  isFiniteNumber(point.longitude);

const isOptionalString = (value) =>
  value === undefined || value === null || typeof value === "string";

// Checks a route object (the shape the frontend gets back from
// POST /API/directions plus start/end labels and trip preferences) before it
// is stored. Returns an error message, or null when the route is acceptable.
export function validateRoute(route) {
  if (!route || typeof route !== "object" || Array.isArray(route)) {
    return "Request body must be a route object";
  }

  if (!isPoint(route.start)) return "start needs numeric latitude and longitude";
  if (!isOptionalString(route.start.label)) return "start.label must be a string";

  if (route.end != null) {
    if (!isPoint(route.end)) return "end needs numeric latitude and longitude";
    if (!isOptionalString(route.end.label)) return "end.label must be a string";
  }

  if (!Array.isArray(route.stops) || route.stops.length === 0) {
    return "stops must be a non-empty array";
  }
  if (route.stops.length > MAX_STOPS) {
    return `stops can hold at most ${MAX_STOPS} entries`;
  }
  if (!route.stops.every(isPoint)) {
    return "every stop needs numeric latitude and longitude";
  }

  if (
    route.geometry?.type !== "LineString" ||
    !Array.isArray(route.geometry.coordinates)
  ) {
    return "geometry must be a GeoJSON LineString";
  }

  if (!isFiniteNumber(route.distanceMiles) || route.distanceMiles < 0) {
    return "distanceMiles must be a non-negative number";
  }
  if (getDurationMinutes(route) === null) {
    return "durationMinutes (or durationHours) must be a non-negative number";
  }

  const trip = route.trip;
  if (trip != null) {
    if (typeof trip !== "object" || Array.isArray(trip)) {
      return "trip must be an object";
    }
    if (!isOptionalString(trip.routeType) || !isOptionalString(trip.tripLength)) {
      return "trip.routeType and trip.tripLength must be strings";
    }
    if (
      trip.interests != null &&
      (!Array.isArray(trip.interests) ||
        trip.interests.length > MAX_INTERESTS ||
        !trip.interests.every((item) => typeof item === "string"))
    ) {
      return "trip.interests must be an array of strings";
    }
  }

  return null;
}

// Mirrors how the frontend derives total minutes. Null if neither field is usable.
export function getDurationMinutes(route) {
  if (isFiniteNumber(route.durationMinutes) && route.durationMinutes >= 0) {
    return Math.round(route.durationMinutes);
  }
  if (isFiniteNumber(route.durationHours) && route.durationHours >= 0) {
    return Math.round(route.durationHours * 60);
  }
  return null;
}
