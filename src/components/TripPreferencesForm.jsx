import { useState } from "react";
import api from "../api";

const roadTripOptions = [
  "Scenic stops",
  "Food",
  "Campgrounds",
  "Hiking",
  "Music",
];

export default function TripPreferencesForm({ onResults }) {
  const [selectedChips, setSelectedChips] = useState(["Scenic stops"]);
  const [formData, setFormData] = useState({
    startingCity: "",
    destinationCity: "",
    routeType: "Coastal drive",
    tripLength: "3 - 5 days",
    // travelers: 2, // collected but not yet used by the backend
  });
  const [status, setStatus] = useState("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const toggleChip = (chip) => {
    setSelectedChips((current) =>
      current.includes(chip)
        ? current.filter((item) => item !== chip)
        : [...current, chip],
    );
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: name === "travelers" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus("loading");
    setErrorMessage("");

    try {
      // Destination is optional: blank means a round trip back to the start.
      const destinationCity = formData.destinationCity.trim();
      const isOneWay = destinationCity !== "";

      const [response, destinationResponse] = await Promise.all([
        api.get("/API/geocode", { params: { city: formData.startingCity } }),
        isOneWay
          ? api.get("/API/geocode", { params: { city: destinationCity } })
          : null,
      ]);

      const { latitude, longitude } = response.data;
      const end = destinationResponse
        ? {
            latitude: destinationResponse.data.latitude,
            longitude: destinationResponse.data.longitude,
            label: destinationResponse.data.displayName || destinationCity,
          }
        : null;

      const placesResponse = await api.get("/API/places", {
        params: {
          latitude,
          longitude,
          ...(end && {
            endLatitude: end.latitude,
            endLongitude: end.longitude,
          }),
          routeType: formData.routeType,
          tripLength: formData.tripLength,
          interests: selectedChips.join(","),
        },
      });

      console.log({
        ...formData,
        interests: selectedChips,
        startCoordinates: { latitude, longitude },
        endCoordinates: end,
        nearbyPlaces: placesResponse.data.places,
      });

      const directionsResponse = await api.post("/API/directions", {
        start: { latitude, longitude },
        ...(end && { end: { latitude: end.latitude, longitude: end.longitude } }),
        waypoints: placesResponse.data.places,
        roundTrip: !end,
      });

      onResults({
        ...directionsResponse.data,
        start: {
          latitude,
          longitude,
          label: response.data.displayName || formData.startingCity,
        },
        end,
      });
      setStatus("idle");
    } catch (error) {
      console.error("Error building trip:", error);
      onResults(null);
      setStatus("error");
      setErrorMessage(
        error.response?.data?.error ||
          "Something went wrong building your route.",
      );
    }
  };

  return (
    <form className="trip-preferences-form" onSubmit={handleSubmit}>
      <div className="label">DarsTrip</div>
      <div className="trip-preferences-header">
        <p className="trip-preferences-kicker">Road trip planner</p>
        <h2 className="trip-preferences-form-title">Plan Your Road Trip</h2>
      </div>

      <div className="form-grid">
        <label className="field">
          <span>Starting city</span>
          <input
            type="text"
            name="startingCity"
            value={formData.startingCity}
            onChange={handleChange}
            placeholder="e.g. Austin, TX"
            required
          />
        </label>

        <label className="field destination-field">
          <span>Destination (optional)</span>
          <input
            type="text"
            name="destinationCity"
            value={formData.destinationCity}
            onChange={handleChange}
            placeholder="e.g. Denver, CO"
            aria-describedby="destination-hint"
            title="Leave blank for a round trip. With a destination, stops are picked along the way and trip length is ignored."
          />
          {/* <small id="destination-hint" className="field-hint">
            Leave blank for a round trip. With a destination, stops are picked
            along the way and trip length is ignored.
          </small> */}
        </label>

        <label className="field">
          <span>Route type</span>
          <select
            name="routeType"
            value={formData.routeType}
            onChange={handleChange}
          >
            <option>Coastal drive</option>
            <option>Mountain loop</option>
            <option>National parks</option>
            <option>Weekend escape</option>
          </select>
        </label>

        <label className="field">
          <span>Trip length</span>
          <select
            name="tripLength"
            value={formData.tripLength}
            onChange={handleChange}
          >
            <option>1 - 2 days</option>
            <option>3 - 5 days</option>
            <option>1 week</option>
            <option>2+ weeks</option>
          </select>
        </label>

        {/* <label className="field">
          <span>Travelers</span>
          <input
            type="number"
            name="travelers"
            min="1"
            max="12"
            value={formData.travelers}
            onChange={handleChange}
          />
        </label> */}
      </div>

      <div className="chip-group" aria-label="Road trip interests">
        {roadTripOptions.map((chip) => {
          const isSelected = selectedChips.includes(chip);

          return (
            <button
              key={chip}
              type="button"
              className={`chip ${isSelected ? "active" : ""}`}
              aria-pressed={isSelected}
              onClick={() => toggleChip(chip)}
            >
              {chip}
            </button>
          );
        })}
      </div>

      {status === "error" && (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      )}

      <button
        type="submit"
        className="primary-btn"
        disabled={status === "loading"}
      >
        {status === "loading" ? "Building your route…" : "Build My Route"}
      </button>
    </form>
  );
}