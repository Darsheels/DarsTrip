const MAPBOX_TOKEN = process.env.MAPBOX_ACCESS_TOKEN;
const DIRECTIONS_URL = "https://api.mapbox.com/directions/v5/mapbox/driving";



const toRad = (deg) => (deg * Math.PI) / 180;

function haversineKm(a, b) {
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) *
      Math.cos(toRad(b.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Greedy ordering: always drive to the closest remaining stop next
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

export async function buildRoute({ start, waypoints, roundTrip = true }) {

  const orderedStops = orderStops(start, waypoints);

  const points = [start, ...orderedStops];
  if (roundTrip) points.push(start);

  // Mapbox Directions accepts at most 25 coordinates
  if (points.length > 25) {
    throw new Error("Too many waypoints (max 25 including start/end)");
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

  return {
    geometry: route.geometry, // GeoJSON LineString, ready for a map
    distanceMiles: Math.round((route.distance / 1609.34) * 10) / 10,
    durationHours: Math.round((route.duration / 3600) * 10) / 10,
    stops: orderedStops,
  };
}