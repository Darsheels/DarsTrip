const MAPBOX_URL = "https://api.mapbox.com/geocoding/v5/mapbox.places";

export async function geocodeCity(cityName) {
  const normalizedCity = String(cityName ?? "").trim();
  const mapboxToken = process.env.MAPBOX_ACCESS_TOKEN?.trim();

  if (!normalizedCity) {
    throw new Error("City name is required");
  }

  if (!mapboxToken) {
    throw new Error("Missing MAPBOX_ACCESS_TOKEN in environment");
  }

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