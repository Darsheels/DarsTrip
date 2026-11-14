// Maps the form's choices to Mapbox Search Box canonical category ids.
// `npm run maps:check-categories` verifies every id below against Mapbox's
// live category list, so run it after editing these tables.
export const routeTypeToCategory = {
  "Coastal drive": "beach",
  "Mountain loop": "mountain",
  "National parks": "national_park",
  "Weekend escape": "tourist_attraction",
};

export const interestToCategory = {
  "Scenic stops": "viewpoint",
  Food: "restaurant",
  Campgrounds: "campground",
  Hiking: "trailhead",
  Music: "music_venue",
};

export const tripLengthToRadiusMeters = {
  "1 - 2 days": 150 * 1609,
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

// Unknown interests are dropped and repeats are collapsed, so a request can
// never cost more Mapbox searches than there are known interests.
export function resolveInterestCategories(interests = []) {
  return [...new Set(interests)]
    .map((interest) => ({ interest, category: interestToCategory[interest] }))
    .filter((item) => item.category);
}
