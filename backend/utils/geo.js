const toRad = (deg) => (deg * Math.PI) / 180;

export function haversineKm(a, b) {
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) *
      Math.cos(toRad(b.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Flat-earth projection around `origin`; accurate enough at road-trip scale.
function toXY(origin, p) {
  const k = Math.cos(toRad(origin.latitude));
  return {
    x: (p.longitude - origin.longitude) * k,
    y: p.latitude - origin.latitude,
  };
}

// How far along the start -> end line a point sits, from 0 (at start) to 1
// (at end). Points behind the start or past the end are clamped.
export function progressAlong(start, end, p) {
  const e = toXY(start, end);
  const q = toXY(start, p);
  const lengthSq = e.x * e.x + e.y * e.y;
  if (lengthSq === 0) return 0;
  const t = (q.x * e.x + q.y * e.y) / lengthSq;
  return Math.min(1, Math.max(0, t));
}

export function interpolate(a, b, t) {
  return {
    latitude: a.latitude + (b.latitude - a.latitude) * t,
    longitude: a.longitude + (b.longitude - a.longitude) * t,
  };
}

// Distance from a point to the straight start -> end segment.
export function distanceToSegmentKm(start, end, p) {
  const t = progressAlong(start, end, p);
  return haversineKm(p, interpolate(start, end, t));
}