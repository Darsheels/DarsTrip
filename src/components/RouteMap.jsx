import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

function createMarkerElement(text, extraClass = "") {
  const el = document.createElement("div");
  el.className = `map-marker ${extraClass}`.trim();
  el.textContent = text;
  return el;
}

export default function RouteMap({ route }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!MAPBOX_TOKEN || !containerRef.current || !route?.geometry) return;

    mapboxgl.accessToken = MAPBOX_TOKEN;

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: "mapbox://styles/mapbox/streets-v12",
      center: [route.start.longitude, route.start.latitude],
      zoom: 8,
    });

    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }));

    const coordinates = route.geometry.coordinates;
    const bounds = coordinates.reduce(
      (acc, coord) => acc.extend(coord),
      new mapboxgl.LngLatBounds(coordinates[0], coordinates[0]),
    );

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
        paint: { "line-color": "#ffffff", "line-width": 8 },
      });

      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        layout: { "line-join": "round", "line-cap": "round" },
        paint: { "line-color": "#695d5d", "line-width": 4 },
      });
    });

    const startPopup = new mapboxgl.Popup({ offset: 20 }).setText(
      route.start.label || "Start",
    );
    new mapboxgl.Marker({ element: createMarkerElement("Start", "start") })
      .setLngLat([route.start.longitude, route.start.latitude])
      .setPopup(startPopup)
      .addTo(map);

    if (route.end) {
      const endPopup = new mapboxgl.Popup({ offset: 20 }).setText(
        route.end.label || "Destination",
      );
      new mapboxgl.Marker({ element: createMarkerElement("End", "end") })
        .setLngLat([route.end.longitude, route.end.latitude])
        .setPopup(endPopup)
        .addTo(map);
    }

    route.stops.forEach((stop, index) => {
      const popup = new mapboxgl.Popup({ offset: 18 }).setText(stop.name);
      new mapboxgl.Marker({ element: createMarkerElement(String(index + 1)) })
        .setLngLat([stop.longitude, stop.latitude])
        .setPopup(popup)
        .addTo(map);
    });

    map.fitBounds(bounds, { padding: 50, duration: 0 });

    return () => map.remove();
  }, [route]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="route-map map-fallback">
        Map unavailable: set VITE_MAPBOX_TOKEN in your .env file.
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="route-map"
      role="img"
      aria-label="Map of your route with numbered stops"
    />
  );
}
