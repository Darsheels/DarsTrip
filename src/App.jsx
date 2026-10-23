import TripPreferencesForm from "./components/TripPreferencesForm";
import { useState } from "react";
import ResultsList from "./components/ResultsList";

function App() {
  const [route, setRoute] = useState(null);

  return (
    <div className="app-content">
      <TripPreferencesForm onResults={setRoute} />
      {route && <ResultsList route={route} />}
    </div>
  );
}

export default App;