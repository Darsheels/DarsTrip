// A route in the shape the frontend saves (see backend/utils/TripValidation.js).
export function validRoute(overrides = {}) {
  return {
    start: {
      latitude: 30.27,
      longitude: -97.74,
      label: "Austin, Texas, United States",
    },
    end: null,
    stops: [
      {
        name: "Zilker Beach",
        address: "1 Main St, Austin, Texas",
        latitude: 30.26,
        longitude: -97.77,
        category: "beach",
        distanceKm: 3,
        reason: "route",
      },
    ],
    legs: [
      { distanceMiles: 2, durationMinutes: 6 },
      { distanceMiles: 2, durationMinutes: 6 },
    ],
    geometry: {
      type: "LineString",
      coordinates: [
        [-97.74, 30.27],
        [-97.77, 30.26],
        [-97.74, 30.27],
      ],
    },
    distanceMiles: 4,
    durationHours: 0.2,
    durationMinutes: 12,
    trip: {
      routeType: "Coastal drive",
      tripLength: "3 - 5 days",
      interests: ["Food"],
    },
    ...overrides,
  };
}
