import { isFiniteNumber, isValidPoint } from "./validation.js";

export const MAX_STOPS = 25;
const MAX_INTERESTS = 20;
// Mapbox "overview=full" geometry for a very long cross-country drive is on the
// order of 100k points; anything far beyond that isn't a real route.
export const MAX_GEOMETRY_POINTS = 200_000;
const MAX_TEXT_LENGTH = 300;

const isOptionalString = (value) =>
  value === undefined || value === null || typeof value === "string";

const isShortString = (value) =>
  typeof value === "string" && value.length <= MAX_TEXT_LENGTH;

const isOptionalShortString = (value) =>
  value === undefined || value === null || isShortString(value);

const isNonNegativeNumber = (value) => isFiniteNumber(value) && value >= 0;

const isPlainObject = (value) =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

// [longitude, latitude] with optional extra values (elevation), as GeoJSON allows.
function isPosition(position) {
  return (
    Array.isArray(position) &&
    position.length >= 2 &&
    isFiniteNumber(position[0]) &&
    isFiniteNumber(position[1]) &&
    Math.abs(position[0]) <= 180 &&
    Math.abs(position[1]) <= 90
  );
}

// What the trip view renders for every stop. Anything the UI reads has to have
// the right type here, or reopening a saved trip could crash React.
function validateStop(stop) {
  if (!isValidPoint(stop)) {
    return "every stop needs numeric latitude and longitude";
  }
  if (!isShortString(stop.name) || stop.name.trim() === "") {
    return "every stop needs a name (string)";
  }
  if (!isOptionalShortString(stop.address)) {
    return "stop.address must be a string";
  }
  if (!isShortString(stop.reason)) {
    return "every stop needs a reason (string)";
  }
  if (!isNonNegativeNumber(stop.distanceKm)) {
    return "every stop needs a non-negative distanceKm";
  }
  return null;
}

function validateLegs(legs, stopCount) {
  if (legs === undefined || legs === null) return null;

  // One leg into each stop, plus the leg to the end (or back to the start).
  if (!Array.isArray(legs) || legs.length > stopCount + 1) {
    return "legs must be an array with at most one entry per stop plus one";
  }
  const ok = legs.every(
    (leg) =>
      isPlainObject(leg) &&
      isNonNegativeNumber(leg.distanceMiles) &&
      isNonNegativeNumber(leg.durationMinutes),
  );
  return ok
    ? null
    : "each leg needs non-negative distanceMiles and durationMinutes";
}

// Checks a route object (the shape the frontend gets back from
// POST /API/directions plus start/end labels and trip preferences) before it
// is stored. Returns an error message, or null when the route is acceptable.
export function validateRoute(route) {
  if (!isPlainObject(route)) {
    return "Request body must be a route object";
  }

  if (!isValidPoint(route.start)) return "start needs numeric latitude and longitude";
  if (!isOptionalShortString(route.start.label)) {
    return "start.label must be a string of at most 300 characters";
  }

  if (route.end != null) {
    if (!isValidPoint(route.end)) return "end needs numeric latitude and longitude";
    if (!isOptionalShortString(route.end.label)) {
      return "end.label must be a string of at most 300 characters";
    }
  }

  if (!Array.isArray(route.stops) || route.stops.length === 0) {
    return "stops must be a non-empty array";
  }
  if (route.stops.length > MAX_STOPS) {
    return `stops can hold at most ${MAX_STOPS} entries`;
  }
  for (const stop of route.stops) {
    const problem = validateStop(stop);
    if (problem) return problem;
  }

  const legsProblem = validateLegs(route.legs, route.stops.length);
  if (legsProblem) return legsProblem;

  const coordinates = route.geometry?.coordinates;
  if (route.geometry?.type !== "LineString" || !Array.isArray(coordinates)) {
    return "geometry must be a GeoJSON LineString";
  }
  if (coordinates.length < 2 || coordinates.length > MAX_GEOMETRY_POINTS) {
    return `geometry must have between 2 and ${MAX_GEOMETRY_POINTS} points`;
  }
  if (!coordinates.every(isPosition)) {
    return "geometry coordinates must be [longitude, latitude] pairs";
  }

  if (!isNonNegativeNumber(route.distanceMiles)) {
    return "distanceMiles must be a non-negative number";
  }
  if (getDurationMinutes(route) === null) {
    return "durationMinutes (or durationHours) must be a non-negative number";
  }

  const trip = route.trip;
  if (trip != null) {
    if (!isPlainObject(trip)) {
      return "trip must be an object";
    }
    if (!isOptionalString(trip.routeType) || !isOptionalString(trip.tripLength)) {
      return "trip.routeType and trip.tripLength must be strings";
    }
    if (
      !isOptionalShortString(trip.routeType) ||
      !isOptionalShortString(trip.tripLength)
    ) {
      return "trip.routeType and trip.tripLength are too long";
    }
    if (
      trip.interests != null &&
      (!Array.isArray(trip.interests) ||
        trip.interests.length > MAX_INTERESTS ||
        !trip.interests.every(isShortString))
    ) {
      return "trip.interests must be an array of short strings";
    }
  }

  return null;
}

// Mirrors how the frontend derives total minutes. Null if neither field is usable.
export function getDurationMinutes(route) {
  if (isNonNegativeNumber(route.durationMinutes)) {
    return Math.round(route.durationMinutes);
  }
  if (isNonNegativeNumber(route.durationHours)) {
    return Math.round(route.durationHours * 60);
  }
  return null;
}
