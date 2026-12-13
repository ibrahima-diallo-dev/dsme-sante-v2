"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import type { RegionStat } from "@/lib/types";

interface SenegalMapProps {
  regions: RegionStat[];
  selectedRegion: string | null;
  onSelectRegion: (region: string) => void;
}

function riskColor(pct: number): string {
  if (pct >= 70) return "#dc2626"; // red-600
  if (pct >= 50) return "#ea580c"; // orange-600
  if (pct >= 30) return "#d97706"; // amber-600
  return "#0d9488"; // teal-600
}

export default function SenegalMap({
  regions,
  selectedRegion,
  onSelectRegion,
}: SenegalMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [14.42, -14.55],
      zoom: 6.5,
      zoomSnap: 0.5,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 12,
      minZoom: 5,
    }).addTo(map);

    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerRef.current;
    if (!group || !regions.length) return;
    group.clearLayers();

    const maxCases = Math.max(...regions.map((r) => r.cas_moyens), 1);

    regions.forEach((r) => {
      const ratio = Math.sqrt(r.cas_moyens / maxCases);
      const radius = 8 + ratio * 18;
      const color = riskColor(r.pct_annees_letalite_elevee);
      const isSelected = selectedRegion === r.region;

      const marker = L.circleMarker([r.lat, r.lon], {
        radius: isSelected ? radius + 3 : radius,
        fillColor: color,
        color: isSelected ? "#0f172a" : "#ffffff",
        weight: isSelected ? 3 : 2,
        opacity: 1,
        fillOpacity: 0.82,
      });

      marker.bindTooltip(
        `<div style="font-size:12px;line-height:1.4">
          <div style="font-weight:700;color:#0f172a">${r.region}</div>
          <div>Années risque élevé : <b>${r.pct_annees_letalite_elevee.toFixed(1)} %</b></div>
          <div>Létalité moyenne : <b>${(r.letalite_moyenne * 1000).toFixed(2)} ‰</b></div>
          <div>Cas moyens/an : <b>${Math.round(r.cas_moyens).toLocaleString("fr-FR")}</b> (${r.n_observations} ans)</div>
        </div>`,
        { direction: "top", offset: [0, -6] }
      );

      marker.on("click", () => onSelectRegion(r.region));
      marker.addTo(group);
    });
  }, [regions, selectedRegion, onSelectRegion]);

  return (
    <div className="relative">
      <div
        ref={containerRef}
        className="h-[440px] w-full rounded-xl border border-slate-200 overflow-hidden"
      />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-medium text-slate-700">% années à létalité élevée :</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-teal-600" /> &lt; 30 %
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-600" /> 30–49 %
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-600" /> 50–69 %
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600" /> ≥ 70 %
          </span>
        </div>
        <span className="text-slate-500">Taille des cercles = volume moyen annuel de cas · Cliquez sur une région</span>
      </div>
    </div>
  );
}
