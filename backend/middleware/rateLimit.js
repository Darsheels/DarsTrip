// In-memory fixed-window rate limiter, keyed by client IP.
//
// Not keyed by X-Session-ID: the browser generates that id itself, so a caller
// could rotate it on every request to dodge the limit.
//
// State lives in this process, so limits are per server instance. If the
// backend is ever scaled to several instances, swap the Map for a shared store
// (e.g. Redis) or move to express-rate-limit with a store.
//
// Behind a proxy or load balancer, set TRUST_PROXY (see server.js); otherwise
// every request appears to come from the proxy's IP and shares one bucket.

export function createRateLimiter({
  windowMs,
  max,
  message = "Too many requests, please try again later.",
  skip = () => false,
}) {
  const hits = new Map(); // ip -> { count, resetAt }

  // Drop expired entries so the Map can't grow without bound.
  const sweep = setInterval(
    () => {
      const now = Date.now();
      for (const [ip, entry] of hits) {
        if (entry.resetAt <= now) hits.delete(ip);
      }
    },
    Math.max(windowMs, 60_000),
  );
  sweep.unref(); // never keep the process alive just for cleanup

  return function rateLimit(req, res, next) {
    if (skip(req)) return next();

    const now = Date.now();
    const ip = req.ip ?? req.socket?.remoteAddress ?? "unknown";

    let entry = hits.get(ip);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(ip, entry);
    }

    entry.count += 1;

    const remaining = Math.max(0, max - entry.count);
    const resetSeconds = Math.ceil((entry.resetAt - now) / 1000);

    res.set({
      "RateLimit-Limit": String(max),
      "RateLimit-Remaining": String(remaining),
      "RateLimit-Reset": String(resetSeconds),
    });

    if (entry.count > max) {
      res.set("Retry-After", String(resetSeconds));
      return res.status(429).json({ error: message });
    }

    next();
  };
}

const MINUTE = 60 * 1000;

// Each Mapbox-backed route gets its own bucket, so heavy use of one (e.g.
// autocomplete while typing) can't lock a user out of the others.
// Tune these numbers as real usage data comes in.

// Backstop across the whole API. Generous because the type-ahead endpoint
// counts toward it too.
export const globalLimiter = createRateLimiter({
  windowMs: 15 * MINUTE,
  max: 600,
});

// Fires on every debounced keystroke in CityAutocomplete.
export const geocodeLimiter = createRateLimiter({
  windowMs: MINUTE,
  max: 60,
  message:
    "Too many location searches. Please slow down and try again shortly.",
});

// One request fans out to up to ~24 Mapbox Search calls.
export const placesLimiter = createRateLimiter({
  windowMs: 10 * MINUTE,
  max: 20,
  message: "Too many route searches. Please wait a few minutes and try again.",
});

// One Mapbox Directions call per request.
export const directionsLimiter = createRateLimiter({
  windowMs: 10 * MINUTE,
  max: 20,
  message: "Too many route requests. Please wait a few minutes and try again.",
});

// Saves and deletes only; reading your own trips is cheap and covered by the
// global limiter. Mounted before the 5mb JSON parser so throttled clients are
// rejected without their body being read.
export const tripsWriteLimiter = createRateLimiter({
  windowMs: 10 * MINUTE,
  max: 30,
  message:
    "Too many changes to your saved trips. Please try again in a few minutes.",
  skip: (req) =>
    req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS",
});