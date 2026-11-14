import { haversineKm, progressAlong } from "../utils/geo.js";

const DIRECTIONS_URL = "https://api.mapbox.com/directions/v5/mapbox/driving";

// Mapbox Directions accepts at most 25 coordinates per request.
export const MAX_ROUTE_POINTS = 25;

function orderStops(start, stops) {
  const remaining = [...stops];
  const ordered = [];
  let current = start;

  while (remaining.length > 0) {
    let nearestIndex = 0;
    let nearestDistance = Infinity;

    remaining.forEach((stop, i) => {
      const d = haversineKm(current, stop);
      if (d < nearestDistance) {
        nearestDistance = d;
        nearestIndex = i;
      }
    });

    current = remaining.splice(nearestIndex, 1)[0];
    ordered.push(current);
  }

  return ordered;
}

// One-way trips: order stops by how far along the start -> end line they sit,
// so the route moves toward the destination instead of zigzagging.
function orderStopsAlongRoute(start, end, stops) {
  return [...stops].sort(
    (a, b) => progressAlong(start, end, a) - progressAlong(start, end, b),
  );
}

// Pass `end` for a one-way trip. Without it, the trip loops back to `start`
// (unless roundTrip is explicitly false).
export async function buildRoute({ start, end, waypoints, roundTrip = true }) {
  const isOneWay = Boolean(end);
  const MAPBOX_TOKEN = process.env.MAPBOX_ACCESS_TOKEN?.trim();
  if (!MAPBOX_TOKEN) {
    throw new Error("Missing MAPBOX_ACCESS_TOKEN in environment");
  }

  const orderedStops = isOneWay
    ? orderStopsAlongRoute(start, end, waypoints)
    : orderStops(start, waypoints);

  const points = [start, ...orderedStops];
  if (isOneWay) points.push(end);
  else if (roundTrip) points.push(start);

  if (points.length > MAX_ROUTE_POINTS) {
    throw new Error(
      `Too many waypoints (max ${MAX_ROUTE_POINTS} including start/end)`,
    );
  }

  const coordinates = points
    .map((p) => `${p.longitude},${p.latitude}`)
    .join(";");
  const params = new URLSearchParams({
    access_token: MAPBOX_TOKEN,
    geometries: "geojson",
    overview: "full",
    steps: "false",
  });

  const response = await fetch(`${DIRECTIONS_URL}/${coordinates}?${params}`);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Mapbox Directions request failed: ${response.status} - ${body}`,
    );
  }

  const data = await response.json();

  if (!data.routes || data.routes.length === 0) {
    return null;
  }

  const route = data.routes[0];

  // legs[i] is the drive from points[i] to points[i + 1]. With points ordered
  // start -> stops -> end/start, legs[i] is the drive that arrives at stop i,
  // and the last leg is the drive to the end (or back to the start).
  const legs = (route.legs ?? []).map((leg) => ({
    distanceMiles: Math.round((leg.distance / 1609.34) * 10) / 10,
    durationMinutes: Math.round(leg.duration / 60),
  }));

  return {
    geometry: route.geometry,
    distanceMiles: Math.round((route.distance / 1609.34) * 10) / 10,
    durationHours: Math.round((route.duration / 3600) * 10) / 10,
    durationMinutes: Math.round(route.duration / 60),
    legs,
    stops: orderedStops,
  };
}