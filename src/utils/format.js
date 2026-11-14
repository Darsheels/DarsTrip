export function formatDuration(totalMinutes) {
  const minutes = Math.max(0, Math.round(totalMinutes));
  const hoursPart = Math.floor(minutes / 60);
  const minutesPart = minutes % 60;

  if (hoursPart === 0) return `${minutesPart} min`;
  if (minutesPart === 0) return `${hoursPart} hr`;
  return `${hoursPart} hr ${minutesPart} min`;
}

export function formatMiles(miles) {
  return `${Number(miles).toLocaleString(undefined, { maximumFractionDigits: 1 })} mi`;
}

export const kmToMiles = (km) => km * 0.621371;

// "Austin, Texas, United States" -> "Austin"
export function cityName(label) {
  return (label ?? "").split(",")[0].trim();
}

// Same wording the backend stores as a saved trip's title
// (backend/utils/TripTitle.js); test/tripTitle.test.js keeps them in sync.
export function tripTitle({ start, end }) {
  const startCity = cityName(start.label) || "Your start";
  const endCity = end ? cityName(end.label) : "";
  return endCity ? `${startCity} to ${endCity}` : `${startCity} round trip`;
}

// Stops matched by the route type have reason "route"; show the type's name instead.
export function reasonLabel(reason, trip) {
  return reason === "route" ? (trip?.routeType ?? "Route type") : reason;
}

export function stopMapsUrl(stop) {
  return `https://www.google.com/maps/search/?api=1&query=${stop.latitude},${stop.longitude}`;
}
