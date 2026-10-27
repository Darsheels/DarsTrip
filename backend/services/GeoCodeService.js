const MAPBOX_URL = "https://api.mapbox.com/geocoding/v5/mapbox.places";

function getMapboxToken() {
  const token = process.env.MAPBOX_ACCESS_TOKEN?.trim();
  if (!token) {
    throw new Error("Missing MAPBOX_ACCESS_TOKEN in environment");
  }
  return token;
}

export async function geocodeCity(cityName) {
  const normalizedCity = String(cityName ?? "").trim();

  if (!normalizedCity) {
    throw new Error("City name is required");
  }

  const mapboxToken = getMapboxToken();

  const encodedCity = encodeURIComponent(normalizedCity);
  const params = new URLSearchParams({
    access_token: mapboxToken,
    limit: "1",
  });

  const response = await fetch(`${MAPBOX_URL}/${encodedCity}.json?${params}`);

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Mapbox request failed: ${response.status} - ${body}`);
  }

  const data = await response.json();

  if (!data.features || data.features.length === 0) {
    return null;
  }

  const [longitude, latitude] = data.features[0].center;

  return {
    latitude,
    longitude,
    displayName: data.features[0].place_name,
  };
}

// Type-ahead suggestions for the starting-city input.
// Each suggestion carries coordinates so the client can skip the extra geocode call.
export async function suggestCities(query, limit = 5) {
  const normalizedQuery = String(query ?? "").trim();

  if (normalizedQuery.length < 2) {
    return [];
  }

  const mapboxToken = getMapboxToken();

  const params = new URLSearchParams({
    access_token: mapboxToken,
    autocomplete: "true",
    types: "place,locality",
    limit: String(limit),
  });

  const response = await fetch(
    `${MAPBOX_URL}/${encodeURIComponent(normalizedQuery)}.json?${params}`,
  );

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Mapbox suggest failed: ${response.status} - ${body}`);
  }

  const data = await response.json();

  return (data.features ?? []).map((feature) => ({
    id: feature.id,
    name: feature.text,
    displayName: feature.place_name,
    longitude: feature.center[0],
    latitude: feature.center[1],
  }));
}
