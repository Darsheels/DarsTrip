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

  const toggleChip = (chip) => {
    setSelectedChips((current) =>
      current.includes(chip)
        ? current.filter((item) => item !== chip)
        : [...current, chip]
    );
  };

  return (
    <div className="trip-preferences-form">
      <div className="trip-preferences-header">
        <p className="trip-preferences-kicker">Road trip planner</p>
        <h2 className="trip-preferences-form-title">Plan Your Road Trip</h2>
      </div>

      <div className="form-grid">
        <label className="field">
          <span>Starting city</span>
          <input type="text" placeholder="e.g. Austin, TX" />
        </label>

        <label className="field">
          <span>Route type</span>
          <select defaultValue="Coastal drive">
            <option>Coastal drive</option>
            <option>Mountain loop</option>
            <option>National parks</option>
            <option>Weekend escape</option>
            <option>Cross-country</option>
          </select>
        </label>

        <label className="field">
          <span>Trip length</span>
          <select defaultValue="3 - 5 days">
            <option>1 - 2 days</option>
            <option>3 - 5 days</option>
            <option>1 week</option>
            <option>2+ weeks</option>
          </select>
        </label>

        <label className="field">
          <span>Travelers</span>
          <input type="number" min="1" max="12" defaultValue="2" />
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

      <button type="submit" className="primary-btn">Build My Route</button>
    </div>
  );
}