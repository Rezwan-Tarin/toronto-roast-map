"use client";

import Map, { Marker, type MapLayerMouseEvent } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { setWorkerUrl } from "maplibre-gl";

// Turbopack can't bundle MapLibre's worker; serve the prebuilt one from /public.
setWorkerUrl("/maplibre-gl-worker.mjs");
import { MAP_STYLES, TORONTO, catMeta, pinSize, type Take } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";

type Props = {
  takes: Take[];
  fresh: Set<string>;
  draft?: { lat: number; lng: number } | null;
  selectedId?: string | null;
  onMapClick?: (lngLat: { lat: number; lng: number }) => void;
  onPinClick?: (take: Take) => void;
  interactive?: boolean;
  scale?: number;
};

export default function TakeMap({
  takes,
  fresh,
  draft,
  selectedId,
  onMapClick,
  onPinClick,
  interactive = true,
  scale = 1,
}: Props) {
  const { theme } = useTheme();
  return (
    <Map
      initialViewState={TORONTO}
      mapStyle={MAP_STYLES[theme]}
      style={{ position: "absolute", inset: 0 }}
      onClick={(e: MapLayerMouseEvent) => onMapClick?.({ lat: e.lngLat.lat, lng: e.lngLat.lng })}
      interactive={interactive}
      attributionControl={{ compact: true }}
    >
      {takes.map((t) => {
        const size = pinSize(t.vote_count) * scale;
        const color = catMeta(t.category).color;
        return (
          <Marker
            key={t.id}
            longitude={t.lng}
            latitude={t.lat}
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              onPinClick?.(t);
            }}
          >
            <div
              className={`pin ${fresh.has(t.id) ? "pin-fresh" : ""}`}
              style={{
                width: size,
                height: size,
                background: color,
                boxShadow: `0 0 ${size / 1.5}px ${color}`,
                outline: selectedId === t.id ? "3px solid var(--fg)" : "none",
                ["--pin-color" as string]: color,
              }}
            />
          </Marker>
        );
      })}
      {draft && (
        <Marker longitude={draft.lng} latitude={draft.lat}>
          <div className="pin pin-draft" style={{ width: 22, height: 22 }} />
        </Marker>
      )}
    </Map>
  );
}
