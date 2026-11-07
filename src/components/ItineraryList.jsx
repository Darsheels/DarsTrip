import {
  CarIcon,
  ChevronIcon,
  ClockIcon,
  ExternalIcon,
  PinIcon,
} from "./icons";
import {
  cityName,
  formatDuration,
  formatMiles,
  kmToMiles,
  reasonLabel,
  stopMapsUrl,
} from "../utils/format";

function Leg({ leg }) {
  if (!leg) return null;

  return (
    <li className="timeline-leg">
      <span>
        <CarIcon width={16} height={16} />
        <span className="visually-hidden">Drive: </span>
        {formatMiles(leg.distanceMiles)}
      </span>
      <span>
        <ClockIcon width={16} height={16} />
        {formatDuration(leg.durationMinutes)}
      </span>
    </li>
  );
}

export default function ItineraryList({ route, activeIndex, onSelect }) {
  const { stops, legs = [], start, end, trip } = route;
  const totalMinutes =
    route.durationMinutes ?? Math.round(route.durationHours * 60);

  return (
    <>
      <ul className="trip-summary" aria-label="Trip summary">
        <li>
          <CarIcon />
          <span>{formatMiles(route.distanceMiles)}</span>
        </li>
        <li>
          <ClockIcon />
          <span>{formatDuration(totalMinutes)}</span>
        </li>
        <li>
          <PinIcon />
          <span>
            {stops.length} {stops.length === 1 ? "stop" : "stops"}
          </span>
        </li>
      </ul>

      <ul className="timeline">
        <li className="timeline-stop timeline-endpoint is-start">
          <span className="timeline-marker" aria-hidden="true" />
          <strong>Start</strong>
          <span>{start.label}</span>
        </li>

        {stops.map((stop, index) => {
          const isActive = index === activeIndex;
          const moreId = `stop-more-${index}`;

          return [
            <Leg key={`leg-${index}`} leg={legs[index]} />,
            <li
              key={`${stop.latitude},${stop.longitude}`}
              className="timeline-stop"
            >
              <span className="timeline-marker" aria-hidden="true">
                {index + 1}
              </span>
              <div className={`stop-card ${isActive ? "active" : ""}`}>
                <button
                  type="button"
                  className="stop-head"
                  aria-expanded={isActive}
                  aria-controls={moreId}
                  onClick={() => onSelect(isActive ? null : index)}
                >
                  <span>
                    <span className="stop-name">
                      <span className="visually-hidden">
                        Stop {index + 1}:{" "}
                      </span>
                      {stop.name}
                    </span>
                    {stop.address && (
                      <span className="stop-address">{stop.address}</span>
                    )}
                    <span className="stop-tag">
                      {reasonLabel(stop.reason, trip)}
                    </span>
                  </span>
                  <ChevronIcon className="stop-chevron" />
                </button>

                <div id={moreId} className="stop-more" hidden={!isActive}>
                  <p>
                    {formatMiles(kmToMiles(stop.distanceKm))} from the start in
                    a straight line
                  </p>
                  <a
                    className="stop-link"
                    href={stopMapsUrl(stop)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View in Google Maps
                    <ExternalIcon width={15} height={15} />
                    <span className="visually-hidden">
                      {" "}
                      (opens in a new tab)
                    </span>
                  </a>
                </div>
              </div>
            </li>,
          ];
        })}

        <Leg leg={legs[stops.length]} />
        <li className="timeline-stop timeline-endpoint is-end">
          <span className="timeline-marker" aria-hidden="true" />
          <strong>{end ? "End" : "Return"}</strong>
          <span>{end ? end.label : `Back at ${cityName(start.label)}`}</span>
        </li>
      </ul>
    </>
  );
}