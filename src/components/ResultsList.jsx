import RouteMap from "./RouteMap";
import { buildGoogleMapsUrl } from "../utils/googleMapsLink";

function formatDriveTime(hours) {
  const totalMinutes = Math.round(hours * 60);
  const hoursPart = Math.floor(totalMinutes / 60);
  const minutesPart = totalMinutes % 60;

  if (hoursPart === 0) return `${minutesPart} min`;
  if (minutesPart === 0) return `${hoursPart} hr`;
  return `${hoursPart} hr ${minutesPart} min`;
}

export default function ResultsList({ route }) {
  return (
    <section className="results-panel" aria-labelledby="results-title">
      <header className="results-header">
        <div>
          <p className="results-kicker">Your itinerary</p>
          <h2 id="results-title">Ordered stops</h2>
        </div>
        <div className="results-actions">
          <div className="route-summary" role="group" aria-label="Route summary">
            <div>
              <span>Total distance</span>
              <strong>{route.distanceMiles} mi</strong>
            </div>
            <div>
              <span>Drive time</span>
              <strong>{formatDriveTime(route.durationHours)}</strong>
            </div>
          </div>
          <a
            className="maps-link"
            href={buildGoogleMapsUrl(route)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open in Google Maps
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </div>
      </header>

      <RouteMap route={route} />

      <ol className="results-list">
        {route.stops.map((stop) => (
          <li
            key={`${stop.latitude},${stop.longitude}`}
            className="result-item"
          >
            <div className="result-stop">
              <h3>{stop.name}</h3>
              <p className="result-address">{stop.address}</p>
              <div className="result-details">
                <span className="result-match">
                  Matched:{" "}
                  {stop.reason === "route" ? "Route type" : stop.reason}
                </span>
                <span>
                  {Math.round(stop.distanceKm * 0.621371 * 10) / 10} mi from
                  start
                </span>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}