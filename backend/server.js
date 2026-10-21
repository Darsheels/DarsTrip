import "./env.js";
import express from "express";
import cors from "cors";
import geocodeRoutes from "./routes/GeoCodeRoute.js";
import placesRoutes from "./routes/PlacesCodeRoute.js";
import directionsRoutes from "./routes/DirectionsCodeRoute.js";

const app = express();

app.use(cors());
app.use(express.json());
app.use("/API/geocode", geocodeRoutes);
app.use("/API/places", placesRoutes);
app.use("/API/directions", directionsRoutes);

app.get("/", (req, res) => {
  res.send("Backend is running");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});