"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

const pin = L.divIcon({ className: "", html: '<div class="map-pin" style="background:#C81D34;width:22px;height:22px"></div>', iconSize: [22, 22], iconAnchor: [11, 11] });

function Clicks({ onPick }: { onPick: (p: { lat: number; lng: number }) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }) });
  return null;
}
function Follow({ value }: { value: { lat: number; lng: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (value) map.setView([value.lat, value.lng], Math.max(map.getZoom(), 16));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.lat, value?.lng]);
  return null;
}

/** Mapa pequeno: toque para marcar o ponto exato do lugar. */
export default function LocationPicker({ value, center, onPick }: { value: { lat: number; lng: number } | null; center: [number, number]; onPick: (p: { lat: number; lng: number }) => void }) {
  return (
    <MapContainer center={value ? [value.lat, value.lng] : center} zoom={value ? 16 : 13} className="w-full h-56 rounded-2xl border border-line z-0" scrollWheelZoom={false}>
      <TileLayer attribution="&copy; OpenStreetMap &copy; CARTO" url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" subdomains="abcd" />
      {value && <Marker position={[value.lat, value.lng]} icon={pin} />}
      <Clicks onPick={onPick} />
      <Follow value={value} />
    </MapContainer>
  );
}
