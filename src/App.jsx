import { useState } from "react";
import TripPreferencesForm from "./components/TripPreferencesForm";
import TripView from "./components/TripView";
import MyTrips from "./components/MyTrips";

function App() {
  const [route, setRoute] = useState(null);
  const [showTrip, setShowTrip] = useState(false);
  // Id of the stored copy of `route`, or null when it hasn't been saved.
  const [savedTripId, setSavedTripId] = useState(null);
  // Bumped after a save so "My trips" reloads.
  const [tripsVersion, setTripsVersion] = useState(0);

  // A freshly built route has not been saved yet.
  const handleResults = (nextRoute) => {
    setRoute(nextRoute);
    setSavedTripId(null);
    setShowTrip(Boolean(nextRoute));
  };

  const handleOpenSaved = (savedRoute, id) => {
    setRoute(savedRoute);
    setSavedTripId(id);
    setShowTrip(true);
  };

  const handleSaved = (id) => {
    setSavedTripId(id);
    setTripsVersion((version) => version + 1);
  };

  // Deleting the trip that's currently loaded lets it be saved again.
  const handleDeleted = (id) => {
    if (id === savedTripId) setSavedTripId(null);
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
        <MyTrips
          refreshKey={tripsVersion}
          onOpen={handleOpenSaved}
          onDeleted={handleDeleted}
        />
      </div>

      {/* The form stays mounted underneath, so "Edit trip" keeps every answer. */}
      {route && showTrip && (
        <TripView
          route={route}
          savedTripId={savedTripId}
          onSaved={handleSaved}
          onClose={() => setShowTrip(false)}
        />
      )}
    </>
  );
}

export default App;
