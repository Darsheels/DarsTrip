import {
  haversineKm,
  interpolate,
  distanceToSegmentKm,
  progressAlong,
} from "../utils/geo.js";
const MAPBOX_SEARCH_URL = "https://api.mapbox.com/search/searchbox/v1/category";

// One-way trips: how far a stop may sit from the straight start -> end line,
// and how many search points we sample along that line.
const ONE_WAY_CORRIDOR_KM = 100;
const MAX_ANCHORS = 4;

export async function findNearbyPlaces({
  latitude,
  longitude,
  category,
  limit = 5,
}) {
  const token = process.env.MAPBOX_ACCESS_TOKEN;
  if (!token) throw new Error("MAPBOX_ACCESS_TOKEN is not set");

  const params = new URLSearchParams({
    access_token: token,
    proximity: `${longitude},${latitude}`,
    limit: String(limit),
  });

  const response = await fetch(`${MAPBOX_SEARCH_URL}/${category}?${params}`);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Mapbox Search (${category}) failed: ${response.status} - ${body}`,
    );
  }

  const data = await response.json();

  return (data.features ?? []).map((feature) => ({
    name: feature.properties.name,
    latitude: feature.geometry.coordinates[1],
    longitude: feature.geometry.coordinates[0],
    address: feature.properties.full_address,
    category,
  }));
}

// Evenly spaced search points from start to end (inclusive). Longer trips get
// more points so stops don't all bunch up near the ends.
function buildAnchors(start, end) {
  const distanceKm = haversineKm(start, end);
  const count = Math.min(
    MAX_ANCHORS,
    Math.max(3, Math.ceil(distanceKm / 400) + 1),
  );
  return Array.from({ length: count }, (_, i) =>
    interpolate(start, end, i / (count - 1)),
  );
}

// Picks `n` items spread across a list that is already in route order.
function pickEvenly(list, n) {
  if (list.length <= n) return list;
  if (n <= 1) return list.slice(0, n);
  return Array.from({ length: n }, (_, i) =>
    list[Math.round((i * (list.length - 1)) / (n - 1))],
  );
}

// Resolves to { places, failedSearches }.
export async function findTripPlaces({
  latitude,
  longitude,
  endLatitude,
  endLongitude,
  primaryCategory,
  interestCategories,
  radiusMeters,
  maxStops = 8,
}) {
  const start = { latitude, longitude };
  const isOneWay =
    Number.isFinite(endLatitude) && Number.isFinite(endLongitude);
  const end = isOneWay
    ? { latitude: endLatitude, longitude: endLongitude }
    : null;
  const radiusKm = radiusMeters ? radiusMeters / 1000 : Infinity;

  // Round trip: search around the start only, capped by the trip-length radius.
  // One way: search around points sampled along the route, keeping stops
  // within a corridor of the start -> end line.
  const anchors = isOneWay ? buildAnchors(start, end) : [start];
  const isInRange = isOneWay
    ? (p) => distanceToSegmentKm(start, end, p) <= ONE_WAY_CORRIDOR_KM
    : (p) => p.distanceKm <= radiusKm;

  const searches = [
    { label: "route", category: primaryCategory, limit: 4 },
    ...interestCategories.map(({ interest, category }) => ({
      label: interest,
      category,
      limit: 2,
    })),
  ];

  // Share each search's quota across the anchors.
  const tasks = searches.flatMap((s) =>
    anchors.map((anchor) => ({
      label: s.label,
      run: () =>
        findNearbyPlaces({
          latitude: anchor.latitude,
          longitude: anchor.longitude,
          category: s.category,
          limit: 10,
        }).then((places) =>
          places
            .map((p) => ({ ...p, distanceKm: Math.round(haversineKm(start, p)) }))
            .filter(isInRange)
            .slice(0, Math.ceil(s.limit / anchors.length))
            .map((p) => ({ ...p, reason: s.label })),
        ),
    })),
  );

  const results = await Promise.allSettled(tasks.map((t) => t.run()));

  // Labels of searches that failed outright (de-duplicated: one label runs once
  // per anchor), so the caller can tell "nothing nearby" from "bad search".
  const failedSearches = new Set();

  results.forEach((r, i) => {
    if (r.status === "rejected") {
      failedSearches.add(tasks[i].label);
      console.error(`Places search "${tasks[i].label}" failed:`, r.reason.message);
    }
  });

  if (results.every((r) => r.status === "rejected")) {
    throw new Error("All place searches failed");
  }

  const seen = new Set();
  const merged = [];

  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    for (const place of r.value) {
      const key = `${place.name}|${place.latitude.toFixed(4)}|${place.longitude.toFixed(4)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(place);
    }
  }

  const failed = [...failedSearches];

  if (!isOneWay) {
    return { places: merged.slice(0, maxStops), failedSearches: failed };
  }

  const inRouteOrder = merged.sort(
    (a, b) => progressAlong(start, end, a) - progressAlong(start, end, b),
  );
  return { places: pickEvenly(inRouteOrder, maxStops), failedSearches: failed };
}
