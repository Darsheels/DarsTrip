import { geocodeCity, suggestCities } from "../services/GeoCodeService.js";

export async function getCoordinates(req, res) {
  const { city } = req.query;

  if (!city) {
    return res.status(400).json({ error: "Missing required query param: city" });
  }

  try {
    const location = await geocodeCity(city);

    if (!location) {
      return res.status(404).json({ error: `No results found for "${city}"` });
    }

    return res.status(200).json(location);
  } catch (err) {
    console.error("Geocode error:", err.message);
    return res.status(502).json({ error: "Geocoding service unavailable" });
  }
}

export async function getCitySuggestions(req, res) {
  const { q } = req.query;

  if (typeof q !== "string" || q.trim().length < 2) {
    return res.status(200).json([]);
  }

  try {
    const suggestions = await suggestCities(q);
    return res.status(200).json(suggestions);
  } catch (err) {
    console.error("City suggest error:", err.message);
    return res.status(502).json({ error: "Suggestion service unavailable" });
  }
}
