import { formatDuration, formatMiles } from "../utils/format";

export default function TripDetails({ route }) {
  const { start, end, stops, trip = {} } = route;
  const totalMinutes =
    route.durationMinutes ?? Math.round(route.durationHours * 60);
  const interests = trip.interests?.length
    ? trip.interests.join(", ")
    : "None selected";

  const rows = [
    ["Start", start.label],
    ["Destination", end ? end.label : "None, round trip"],
    ["Route type", trip.routeType ?? "Not set"],
    [
      "Trip length",
      end ? "Set by your destination" : (trip.tripLength ?? "Not set"),
    ],
    ["Interests", interests],
    ["Total distance", formatMiles(route.distanceMiles)],
    ["Drive time", formatDuration(totalMinutes)],
    ["Stops", String(stops.length)],
  ];

  return (
    <dl className="details-list">
      {rows.map(([term, value]) => (
        <div key={term} className="details-row">
          <dt>{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
