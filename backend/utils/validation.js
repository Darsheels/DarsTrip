// Small input-validation helpers shared by the controllers.

export const isFiniteNumber = (value) =>
  typeof value === "number" && Number.isFinite(value);

export const isValidLatitude = (value) =>
  isFiniteNumber(value) && value >= -90 && value <= 90;

export const isValidLongitude = (value) =>
  isFiniteNumber(value) && value >= -180 && value <= 180;

// A {latitude, longitude} pair of in-range numbers. 0 is a valid coordinate.
export const isValidPoint = (point) =>
  Boolean(point) &&
  typeof point === "object" &&
  isValidLatitude(point.latitude) &&
  isValidLongitude(point.longitude);

// Query-string value -> number. Anything that isn't a plain numeric string
// (missing, empty, repeated param, "abc") becomes NaN, so callers can run the
// result straight through isValidLatitude/isValidLongitude.
export function parseCoordinate(value) {
  if (typeof value !== "string" || value.trim() === "") return Number.NaN;
  return Number(value);
}
