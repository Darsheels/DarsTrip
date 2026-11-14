import { lazy, Suspense, useState } from "react";
import TripPreferencesForm from "./components/TripPreferencesForm";
import MyTrips from "./components/MyTrips";

// TripView pulls in mapbox-gl, by far the heaviest dependency, so it loads only
// once someone actually opens a trip.
const TripView = lazy(() => import("./components/TripView"));

function App() {
  const [route, setRoute] = useState(null);
  const [showTrip, setShowTrip] = useState(false);
  const [savedTripId, setSavedTripId] = useState(null);
  const [tripsVersion, setTripsVersion] = useState(0);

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

  const handleDeleted = (id) => {
    if (id === savedTripId) setSavedTripId(null);
  };

  const isTripOpen = Boolean(route) && showTrip;

  return (
    <>
      {/* The trip view is a full-screen overlay, so take the page behind it out
          of the tab order and the accessibility tree while it is open. */}
      <div className="app-content" inert={isTripOpen}>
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

      {isTripOpen && (
        <Suspense
          fallback={
            <div className="trip-loading" role="status">
              Loading your trip…
            </div>
          }
        >
          <TripView
            route={route}
            savedTripId={savedTripId}
            onSaved={handleSaved}
            onClose={() => setShowTrip(false)}
          />
        </Suspense>
      )}
    </>
  );
}

export default App;
