import "./env.js";
import express from "express";
import cors from "cors";
import db from "./db.js";
import geocodeRoutes from "./routes/GeoCodeRoute.js";
import placesRoutes from "./routes/PlacesCodeRoute.js";
import directionsRoutes from "./routes/DirectionsCodeRoute.js";
import tripsRoutes from "./routes/TripsRoute.js";
import { securityHeaders } from "./middleware/securityHeaders.js";
import {
  directionsLimiter,
  geocodeLimiter,
  globalLimiter,
  placesLimiter,
  tripsWriteLimiter,
} from "./middleware/rateLimit.js";

const app = express();

// Rate limits key on req.ip. Behind a reverse proxy or host load balancer, set
// TRUST_PROXY to the number of proxy hops (usually 1); otherwise every request
// looks like it comes from the proxy and they all share one bucket.
if (process.env.TRUST_PROXY) {
  const hops = Number(process.env.TRUST_PROXY);
  app.set("trust proxy", Number.isInteger(hops) ? hops : process.env.TRUST_PROXY);
}

app.disable("x-powered-by");
app.use(securityHeaders);

// CORS_ORIGIN is a comma-separated list of allowed frontend origins, e.g.
// "https://darstrip.example.com". Leaving it unset allows any origin, which is
// convenient in development but should not be the production setting.
const allowedOrigins = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (allowedOrigins.length === 0 && process.env.NODE_ENV === "production") {
  console.warn(
    "CORS_ORIGIN is not set: this API accepts requests from any origin.",
  );
}

// cors() first so 429 responses still carry CORS headers and the browser can
// read them; preflight requests end inside cors() and never count as hits.
app.use(cors(allowedOrigins.length > 0 ? { origin: allowedOrigins } : undefined));
app.use(globalLimiter);
// A saved trip carries the full route geometry, which can exceed the default
// 100kb JSON limit (a long cross-country route is a few MB of coordinates).
// validateRoute() caps the point count and checks every coordinate. This
// router gets its own parser and must be mounted
// before the global one below, which would otherwise reject the body first.
// The write limiter sits ahead of that parser so throttled clients are
// rejected before a 5mb body is read.
app.use(
  "/API/trips",
  tripsWriteLimiter,
  express.json({ limit: "5mb" }),
  tripsRoutes,
);
app.use(express.json());
app.use("/API/geocode", geocodeLimiter, geocodeRoutes);
app.use("/API/places", placesLimiter, placesRoutes);
app.use("/API/directions", directionsLimiter, directionsRoutes);

app.get("/", (req, res) => {
  res.send("Backend is running");
});

// Turns body-parser failures (bad JSON, body too large) into JSON responses
// instead of Express's default HTML error page.
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.status && err.status < 500) {
    return res.status(err.status).json({
      error:
        err.type === "entity.too.large"
          ? "Request body too large"
          : "Invalid request",
    });
  }

  console.error("Unhandled error:", err);
  return res.status(500).json({ error: "Internal server error" });
});

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

// Stop accepting requests, then close the database pool before exiting.
function shutdown() {
  server.close(() => {
    db.end().finally(() => process.exit(0));
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);