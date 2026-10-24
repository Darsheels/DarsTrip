// Builds a Google Maps directions URL for a round trip: start -> stops -> start.
// Google Maps URLs accept up to 9 waypoints; the backend returns at most 8 stops.
const MAX_WAYPOINTS = 9;

const toPoint = ({ latitude, longitude }) => `${latitude},${longitude}`;

export function buildGoogleMapsUrl(route) {
  const { start, stops = [] } = route;
  const origin = toPoint(start);

  const params = new URLSearchParams({
    api: "1",
    origin,
    destination: origin,
    travelmode: "driving",
  });

  const waypoints = stops.slice(0, MAX_WAYPOINTS).map(toPoint);
  if (waypoints.length > 0) {
    params.set("waypoints", waypoints.join("|"));
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
