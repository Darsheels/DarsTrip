export const routeTypeToCategory = {
  "Coastal drive": "beach",
  "Mountain loop": "national_park",
  "National parks": "national_park",
  "Weekend escape": "tourist_attraction",
  "Cross-country": "tourist_attraction", 
};

export const tripLengthToRadiusMeters = {
  "1 - 2 days": 150 * 1609, // ~150 miles
  "3 - 5 days": 300 * 1609,
  "1 week": 500 * 1609,
  "2+ weeks": 800 * 1609,
};

export function resolveSearchParams({ routeType, tripLength }) {
  return {
    category: routeTypeToCategory[routeType] ?? "tourist_attraction",
    radiusMeters: tripLengthToRadiusMeters[tripLength] ?? (300 * 1609),
  };
}