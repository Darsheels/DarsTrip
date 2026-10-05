const MAPBOX_SEARCH_URL = "https://api.mapbox.com/search/searchbox/v1/category";

export async function findNearbyPlaces({
  latitude,
  longitude,
  category,
  radiusMeters,
  limit = 5,
}) {
  const mapboxToken = process.env.MAPBOX_ACCESS_TOKEN?.trim();

  if (!mapboxToken) {
    throw new Error("Missing MAPBOX_ACCESS_TOKEN in environment");
  }

  const params = new URLSearchParams({
    access_token: mapboxToken,
    proximity: `${longitude},${latitude}`,
    limit: String(limit),
  });

  const response = await fetch(`${MAPBOX_SEARCH_URL}/${category}?${params}`);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Mapbox Search request failed: ${response.status} - ${body}`,
    );
  }

  const data = await response.json();

  if (!data.features || data.features.length === 0) {
    return [];
  }

  return data.features
    .filter((feature) => {
      if (!radiusMeters) return true;
      const distance = feature.properties?.distance;
      return distance == null || distance <= radiusMeters;
    })
    .map((feature) => ({
      name: feature.properties.name,
      latitude: feature.geometry.coordinates[1],
      longitude: feature.geometry.coordinates[0],
      address: feature.properties.full_address,
    }));
}