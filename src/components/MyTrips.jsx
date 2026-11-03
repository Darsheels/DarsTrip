import { useEffect, useState } from "react";
import api from "../api";
import { TrashIcon } from "./icons";
import { formatDuration, formatMiles } from "../utils/format";
import "./MyTrips.css";

const formatSavedDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const errorText = (error, fallback) => error.response?.data?.error || fallback;

// Lists the trips saved by this browser session. `refreshKey` changes when a
// trip is saved elsewhere, which reloads the list.
export default function MyTrips({ refreshKey, onOpen, onDeleted }) {
  const [trips, setTrips] = useState([]);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [error, setError] = useState("");
  const [openingId, setOpeningId] = useState(null);
  const [confirmingId, setConfirmingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    let ignore = false;

    api
      .get("/API/trips")
      .then(({ data }) => {
        if (ignore) return;
        setTrips(data);
        setStatus("ready");
      })
      .catch((err) => {
        if (ignore) return;
        console.error("Error loading trips:", err);
        setError(errorText(err, "Couldn't load your saved trips."));
        setStatus("error");
      });

    return () => {
      ignore = true;
    };
  }, [refreshKey]);

  const handleOpen = async (trip) => {
    setOpeningId(trip.id);
    setError("");

    try {
      const { data } = await api.get(`/API/trips/${trip.id}`);
      onOpen(data.route, data.id);
    } catch (err) {
      console.error("Error opening trip:", err);
      setError(errorText(err, "Couldn't open that trip."));
    } finally {
      setOpeningId(null);
    }
  };

  const handleDelete = async (trip) => {
    setDeletingId(trip.id);
    setError("");

    try {
      await api.delete(`/API/trips/${trip.id}`);
      setTrips((current) => current.filter((item) => item.id !== trip.id));
      setConfirmingId(null);
      onDeleted?.(trip.id);
    } catch (err) {
      console.error("Error deleting trip:", err);
      setError(errorText(err, "Couldn't delete that trip."));
    } finally {
      setDeletingId(null);
    }
  };

  // Nothing saved yet: keep the home screen uncluttered.
  if (status === "loading" || (status === "ready" && trips.length === 0)) {
    return null;
  }

  return (
    <section className="my-trips" aria-labelledby="my-trips-heading">
      <div className="my-trips-header">
        <h2 id="my-trips-heading">My trips</h2>
        <p>Saved on this browser only.</p>
      </div>

      {error && (
        <p className="my-trips-error" role="alert">
          {error}
        </p>
      )}

      <ul className="my-trips-list">
        {trips.map((trip) => {
          const isConfirming = confirmingId === trip.id;
          const isDeleting = deletingId === trip.id;
          const isOpening = openingId === trip.id;

          return (
            <li key={trip.id} className="my-trip">
              <button
                type="button"
                className="my-trip-open"
                onClick={() => handleOpen(trip)}
                disabled={isOpening || isDeleting}
              >
                <span className="my-trip-title">{trip.title}</span>
                <span className="my-trip-meta">
                  {formatMiles(trip.distanceMiles)} ·{" "}
                  {formatDuration(trip.durationMinutes)} · {trip.stopCount}{" "}
                  {trip.stopCount === 1 ? "stop" : "stops"}
                </span>
                <span className="my-trip-meta">
                  {[trip.routeType, `Saved ${formatSavedDate(trip.createdAt)}`]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                {isOpening && <span className="my-trip-meta">Opening…</span>}
              </button>

              {isConfirming ? (
                <div className="my-trip-confirm" role="group" aria-label="Confirm delete">
                  <button
                    type="button"
                    className="my-trip-danger"
                    onClick={() => handleDelete(trip)}
                    disabled={isDeleting}
                  >
                    {isDeleting ? "Deleting…" : "Delete"}
                  </button>
                  <button
                    type="button"
                    className="my-trip-cancel"
                    onClick={() => setConfirmingId(null)}
                    disabled={isDeleting}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="my-trip-delete"
                  onClick={() => setConfirmingId(trip.id)}
                  disabled={isOpening}
                >
                  <TrashIcon width={18} height={18} />
                  <span className="visually-hidden">Delete {trip.title}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
