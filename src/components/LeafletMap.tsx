"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import { MapContainer, Marker, TileLayer, useMap } from "react-leaflet";
import type { Place } from "./MapClient";

function useDark() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const read = () => {
      const forced = document.documentElement.getAttribute("data-theme");
      setDark(forced ? forced === "dark" : mq.matches);
    };
    read();
    mq.addEventListener("change", read);
    const obs = new MutationObserver(read);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => (mq.removeEventListener("change", read), obs.disconnect());
  }, []);
  return dark;
}

function Focus({ focus }: { focus: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (focus) map.setView(focus, Math.max(map.getZoom(), 15), { animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.[0], focus?.[1]]);
  return null;
}

function Fit({ places, skip }: { places: Place[]; skip: boolean }) {
  const map = useMap();
  useEffect(() => {
      if (skip || places.length < 2) return;
    map.fitBounds(L.latLngBounds(places.map((p) => [p.lat, p.lng])), { paddingTopLeft: [40, 140], paddingBottomRight: [40, 80], maxZoom: 15 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [places.map((p) => p.key).join()]);
  return null;
}

const icon = (p: Place, selected: boolean) =>
  L.divIcon({
    className: "",
    html: `<div class="map-pin ${p.live ? "map-pin-live" : ""}" style="background:var(--c-${p.cat});${selected ? "outline:3px solid var(--ink);outline-offset:2px;" : ""}"></div>`,
    iconSize: p.live ? [22, 22] : [18, 18],
    iconAnchor: p.live ? [11, 11] : [9, 9],
  });

export default function LeafletMap({
  places,
  center,
  focus,
  selected,
  onSelect,
}: {
  places: Place[];
  center: [number, number];
  focus: [number, number] | null;
  selected: string | null;
  onSelect: (k: string) => void;
}) {
  const dark = useDark();
  return (
    <MapContainer center={center} zoom={14} zoomControl={false} className="w-full h-full" attributionControl>
      <TileLayer
        key={dark ? "d" : "l"}
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
        url={`https://{s}.basemaps.cartocdn.com/${dark ? "dark_all" : "rastertiles/voyager"}/{z}/{x}/{y}{r}.png`}
        subdomains="abcd"
        maxZoom={19}
      />
      {places.map((p) => (
        <Marker
          key={p.key}
          position={[p.lat, p.lng]}
          icon={icon(p, p.key === selected)}
          zIndexOffset={p.live ? 1000 : 0}
          eventHandlers={{ click: () => onSelect(p.key) }}
          title={p.name}
          keyboard
        />
      ))}
      <Focus focus={focus} />
      <Fit places={places} skip={!!focus} />
    </MapContainer>
  );
}
