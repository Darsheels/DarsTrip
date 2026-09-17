import { useState } from "react";

const roadTripOptions = [
  "Scenic stops",
  "Food",
  "Campgrounds",
  "Hiking",
  "Music",
];

export default function TripPreferencesForm() {
  const [selectedChips, setSelectedChips] = useState(["Scenic stops"]);
  const [formData, setFormData] = useState({
    startingCity: "",
    routeType: "Coastal drive",
    tripLength: "3 - 5 days",
    travelers: 2,
  });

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

  const handleSubmit = (event) => {
    event.preventDefault();
    console.log({
      ...formData,
      interests: selectedChips,
    });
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
            <option>Cross-country</option>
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

        <label className="field">
          <span>Travelers</span>
          <input
            type="number"
            name="travelers"
            min="1"
            max="12"
            value={formData.travelers}
            onChange={handleChange}
          />
        </label>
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

      <button type="submit" className="primary-btn">
        Build My Route
      </button>
    </form>
  );
}