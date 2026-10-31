import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;
const ROUTE_BLUE = "#1f5fe0";

const prefersReducedMotion = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

// Mapbox positions a marker by setting `transform` on its element, so the
// visible circle is a child; that lets the active pin scale without a clash.
function createPin({ label, className = "", ariaLabel, onActivate }) {
  const el = document.createElement("div");
  el.className = `map-pin ${className}`.trim();

  const dot = document.createElement("div");
  dot.className = "map-pin-dot";
  dot.textContent = label;
  el.appendChild(dot);

  if (onActivate) {
    el.tabIndex = 0;
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", ariaLabel);
    el.addEventListener("click", (event) => {
      event.stopPropagation();
      onActivate();
    });
    el.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onActivate();
      }
    });
  }

  return el;
}

export default function RouteMap({ route, activeIndex = null, onSelect }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const pinsRef = useRef([]);
  const popupRef = useRef(null);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Build the map once per route.
  useEffect(() => {
    if (!MAPBOX_TOKEN || !containerRef.current || !route?.geometry) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/light-v11",
      center: [route.start.longitude, route.start.latitude],
      zoom: 8,
    });
    mapRef.current = map;

    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");

    popupRef.current = new mapboxgl.Popup({
      closeButton: false,
      closeOnClick: false,
      offset: 24,
      className: "trip-popup",
    });

    map.on("load", () => {
      map.addSource("route", {
        type: "geojson",
        data: { type: "Feature", properties: {}, geometry: route.geometry },
      });

      map.addLayer({
        id: "route-casing",
        type: "line",
        source: "route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#ffffff", "line-width": 9 },
      });

      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": ROUTE_BLUE, "line-width": 5 },
      });
    });

    new mapboxgl.Marker({
      element: createPin({ label: "Start", className: "start" }),
    })
      .setLngLat([route.start.longitude, route.start.latitude])
      .addTo(map);

    if (route.end) {
      new mapboxgl.Marker({
        element: createPin({ label: "End", className: "end" }),
      })
        .setLngLat([route.end.longitude, route.end.latitude])
        .addTo(map);
    }

    pinsRef.current = route.stops.map((stop, index) => {
      const el = createPin({
        label: String(index + 1),
        ariaLabel: `Stop ${index + 1}: ${stop.name}`,
        onActivate: () => onSelectRef.current?.(index),
      });
      new mapboxgl.Marker({ element: el })
        .setLngLat([stop.longitude, stop.latitude])
        .addTo(map);
      return el;
    });

    const coordinates = route.geometry.coordinates;
    const bounds = coordinates.reduce(
      (acc, coord) => acc.extend(coord),
      new mapboxgl.LngLatBounds(coordinates[0], coordinates[0]),
    );
    map.fitBounds(bounds, { padding: 70, duration: 0 });

    // The container changes size with the layout (sidebar, mobile stack).
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      popupRef.current = null;
      pinsRef.current = [];
    };
  }, [route]);

  // Highlight the selected stop and bring it into view.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    pinsRef.current.forEach((el, index) => {
      const isActive = index === activeIndex;
      el.classList.toggle("active", isActive);
      el.style.zIndex = isActive ? "2" : "";
    });

    const popup = popupRef.current;
    const stop = activeIndex === null ? null : route.stops[activeIndex];

    if (!stop) {
      popup?.remove();
      return;
    }

    const center = [stop.longitude, stop.latitude];
    popup?.setLngLat(center).setText(stop.name).addTo(map);
    map.easeTo({
      center,
      zoom: Math.max(map.getZoom(), 9),
      duration: prefersReducedMotion() ? 0 : 700,
    });
  }, [activeIndex, route]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="trip-map map-fallback">
        Map unavailable: set VITE_MAPBOX_TOKEN in your .env file.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="trip-map"
      role="img"
      aria-label="Map of your route with numbered stops"
    />
  );
}
