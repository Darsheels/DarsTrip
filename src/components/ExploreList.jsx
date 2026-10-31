import { reasonLabel } from "../utils/format";

export default function ExploreList({ route, activeIndex, onSelect }) {
  const groups = new Map();

  route.stops.forEach((stop, index) => {
    if (!groups.has(stop.reason)) groups.set(stop.reason, []);
    groups.get(stop.reason).push({ stop, index });
  });

  return (
    <>
      <p className="panel-intro">
        Every stop on your route, grouped by what it matches. Pick one to see it
        on the map.
      </p>

      {[...groups].map(([reason, items]) => (
        <section key={reason} className="explore-group">
          <h3>
            {reasonLabel(reason, route.trip)}
            <span className="group-count">{items.length}</span>
          </h3>
          <ul>
            {items.map(({ stop, index }) => (
              <li key={`${stop.latitude},${stop.longitude}`}>
                <button
                  type="button"
                  className="explore-item"
                  aria-pressed={index === activeIndex}
                  onClick={() => onSelect(index)}
                >
                  <span className="explore-number" aria-hidden="true">
                    {index + 1}
                  </span>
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
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
