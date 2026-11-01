import "./env.js";
import express from "express";
import cors from "cors";
import db from "./db.js";
import geocodeRoutes from "./routes/GeoCodeRoute.js";
import placesRoutes from "./routes/PlacesCodeRoute.js";
import directionsRoutes from "./routes/DirectionsCodeRoute.js";
import tripsRoutes from "./routes/TripsRoute.js";

const app = express();

app.use(cors());
// A saved trip carries the full route geometry, which can exceed the default
// 100kb JSON limit. This router gets its own parser and must be mounted
// before the global one below, which would otherwise reject the body first.
app.use("/API/trips", express.json({ limit: "5mb" }), tripsRoutes);
app.use(express.json());
app.use("/API/geocode", geocodeRoutes);
app.use("/API/places", placesRoutes);
app.use("/API/directions", directionsRoutes);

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
