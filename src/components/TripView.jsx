import { useEffect, useRef, useState } from "react";
import RouteMap from "./RouteMap";
import ItineraryList from "./ItineraryList";
import ExploreList from "./ExploreList";
import TripDetails from "./TripDetails";
import { ArrowLeftIcon, BookmarkIcon, CheckIcon, ExternalIcon } from "./icons";
import api from "../api";
import { buildGoogleMapsUrl } from "../utils/googleMapsLink";
import { cityName, tripTitle } from "../utils/format";
import "./TripView.css";

const TABS = [
  { id: "itinerary", label: "Itinerary" },
  { id: "details", label: "Details" },
  { id: "explore", label: "Explore" },
];

// `savedTripId` is set when this route is already stored (just saved, or opened
// from "My trips"); `onSaved(id)` tells the parent a new save succeeded.
export default function TripView({ route, onClose, savedTripId = null, onSaved }) {
  const [tab, setTab] = useState("itinerary");
  const [activeIndex, setActiveIndex] = useState(null);
  const [saveStatus, setSaveStatus] = useState("idle"); // idle | saving | error
  const [saveError, setSaveError] = useState("");
  const titleRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const isSaved = savedTripId !== null;

  const handleSave = async () => {
    if (isSaved || saveStatus === "saving") return;

    setSaveStatus("saving");
    setSaveError("");

    try {
      const { data } = await api.post("/API/trips", route);
      setSaveStatus("idle");
      onSaved?.(data.id);
    } catch (error) {
      console.error("Error saving trip:", error);
      setSaveStatus("error");
      setSaveError(error.response?.data?.error || "Couldn't save this trip.");
    }
  };

  useEffect(() => {
    // The trip view covers the page, so stop the form behind it from scrolling.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Remember what had focus (usually the "Build My Route" button) so closing
    // the view puts the keyboard user back where they were.
    const previouslyFocused = document.activeElement;
    titleRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        onCloseRef.current?.();
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      if (
        previouslyFocused instanceof HTMLElement &&
        document.contains(previouslyFocused)
      ) {
        previouslyFocused.focus();
      }
    };
  }, []);

  const handleTabKeyDown = (event) => {
    const current = TABS.findIndex((t) => t.id === tab);
    let next = null;

    if (event.key === "ArrowRight") next = (current + 1) % TABS.length;
    if (event.key === "ArrowLeft") {
      next = (current - 1 + TABS.length) % TABS.length;
    }
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = TABS.length - 1;
    if (next === null) return;

    event.preventDefault();
    setTab(TABS[next].id);
    document.getElementById(`trip-tab-${TABS[next].id}`)?.focus();
  };

  const startCity = cityName(route.start.label) || "Your start";
  const endCity = route.end ? cityName(route.end.label) : "";
  const title = tripTitle(route);
  const subtitle = endCity
    ? "One-way road trip"
    : `Loop starting and ending in ${startCity}`;

  return (
    <main className="trip-view" aria-label="Your road trip">
      <aside className="trip-sidebar">
        <header className="trip-hero">
          <svg
            className="trip-hero-art"
            viewBox="0 0 400 190"
            preserveAspectRatio="xMidYMax slice"
            aria-hidden="true"
          >
            <circle cx="292" cy="90" r="26" fill="#f4b27a" opacity="0.9" />
            <path
              d="M0 150 L60 108 L105 138 L170 82 L240 140 L300 112 L400 152 V190 H0Z"
              fill="#3b3f66"
              opacity="0.85"
            />
            <path
              d="M0 172 L70 134 L130 162 L205 120 L270 164 L330 140 L400 170 V190 H0Z"
              fill="#1b2140"
            />
          </svg>

          <button type="button" className="trip-back" onClick={onClose}>
            <ArrowLeftIcon width={16} height={16} />
            Edit trip
          </button>

          <div className="trip-hero-text">
            <h1 ref={titleRef} tabIndex={-1}>
              {title}
            </h1>
            <p>{subtitle}</p>
          </div>
        </header>

        <div
          className="trip-tabs"
          role="tablist"
          aria-label="Trip sections"
          onKeyDown={handleTabKeyDown}
        >
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              id={`trip-tab-${id}`}
              type="button"
              role="tab"
              className="trip-tab"
              aria-selected={tab === id}
              aria-controls={`trip-panel-${id}`}
              tabIndex={tab === id ? 0 : -1}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {TABS.map(({ id }) => (
          <div
            key={id}
            id={`trip-panel-${id}`}
            className="trip-panel"
            role="tabpanel"
            aria-labelledby={`trip-tab-${id}`}
            tabIndex={0}
            hidden={tab !== id}
          >
            {id === "itinerary" && (
              <ItineraryList
                route={route}
                activeIndex={activeIndex}
                onSelect={setActiveIndex}
              />
            )}
            {id === "details" && <TripDetails route={route} />}
            {id === "explore" && (
              <ExploreList
                route={route}
                activeIndex={activeIndex}
                onSelect={setActiveIndex}
              />
            )}
          </div>
        ))}

        <footer className="trip-footer">
          <button
            type="button"
            className={`trip-save-btn ${isSaved ? "is-saved" : ""}`.trim()}
            onClick={handleSave}
            disabled={isSaved || saveStatus === "saving"}
          >
            {isSaved ? (
              <CheckIcon width={17} height={17} />
            ) : (
              <BookmarkIcon width={17} height={17} />
            )}
            {isSaved
              ? "Saved to My trips"
              : saveStatus === "saving"
                ? "Saving…"
                : "Save trip"}
          </button>
          {saveStatus === "error" && (
            <p className="trip-save-error" role="alert">
              {saveError}
            </p>
          )}
          <p className="trip-save-note">
            {isSaved
              ? "Saved on this browser only."
              : "Trips are saved on this browser only."}
          </p>
          <a
            className="trip-maps-link"
            href={buildGoogleMapsUrl(route)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open in Google Maps
            <ExternalIcon width={17} height={17} />
            <span className="visually-hidden"> (opens in a new tab)</span>
          </a>
        </footer>
      </aside>

      <section className="trip-map-wrap">
        <RouteMap
          route={route}
          activeIndex={activeIndex}
          onSelect={setActiveIndex}
        />
      </section>
    </main>
  );
}
