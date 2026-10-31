import { useState } from "react";
import TripPreferencesForm from "./components/TripPreferencesForm";
import TripView from "./components/TripView";

function App() {
  const [route, setRoute] = useState(null);
  const [showTrip, setShowTrip] = useState(false);

  const handleResults = (nextRoute) => {
    setRoute(nextRoute);
    setShowTrip(Boolean(nextRoute));
  };

  return (
    <>
      <div className="app-content">
        <TripPreferencesForm onResults={handleResults} />
        {route && !showTrip && (
          <button
            type="button"
            className="view-trip-btn"
            onClick={() => setShowTrip(true)}
          >
            Back to your route
          </button>
        )}
      </div>

      {/* The form stays mounted underneath, so "Edit trip" keeps every answer. */}
      {route && showTrip && (
        <TripView route={route} onClose={() => setShowTrip(false)} />
      )}
    </>
  );
}

export default App;
