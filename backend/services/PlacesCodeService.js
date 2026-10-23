import { haversineKm } from "../utils/geo.js";
const MAPBOX_SEARCH_URL = "https://api.mapbox.com/search/searchbox/v1/category";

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

export async function findTripPlaces({
  latitude,
  longitude,
  primaryCategory,
  interestCategories,
  radiusMeters,
  maxStops = 8,
}) {
  const start = { latitude, longitude };
  const radiusKm = radiusMeters ? radiusMeters / 1000 : Infinity;

  const searches = [
    { label: "route", category: primaryCategory, limit: 4 },
    ...interestCategories.map(({ interest, category }) => ({
      label: interest,
      category,
      limit: 2,
    })),
  ];

  const results = await Promise.allSettled(
    searches.map((s) =>
      findNearbyPlaces({ latitude, longitude, category: s.category, limit: 10 }).then(
        (places) =>
          places
            .map((p) => ({ ...p, distanceKm: Math.round(haversineKm(start, p)) }))
            .filter((p) => p.distanceKm <= radiusKm)
            .slice(0, s.limit)
            .map((p) => ({ ...p, reason: s.label })),
      ),
    ),
  );

  results.forEach((r, i) => {
    if (r.status === "rejected") {
      console.error(
        `Places search "${searches[i].label}" failed:`,
        r.reason.message,
      );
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

  return merged.slice(0, maxStops);
}