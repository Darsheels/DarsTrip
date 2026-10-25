// Builds a Google Maps directions URL: start -> stops -> end.
// With no `end` on the route it is a round trip, so the end is the start.
// Google Maps URLs accept up to 9 waypoints; the backend returns at most 8 stops.
const MAX_WAYPOINTS = 9;

const toPoint = ({ latitude, longitude }) => `${latitude},${longitude}`;

export function buildGoogleMapsUrl(route) {
  const { start, end, stops = [] } = route;
  const origin = toPoint(start);

  const params = new URLSearchParams({
    api: "1",
    origin,
    destination: end ? toPoint(end) : origin,
    travelmode: "driving",
  });

  const waypoints = stops.slice(0, MAX_WAYPOINTS).map(toPoint);
  if (waypoints.length > 0) {
    params.set("waypoints", waypoints.join("|"));
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
