"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { ArrowRight } from "lucide-react";
import type { OverviewResponse } from "@/lib/types";

const SenegalMap = dynamic(() => import("./SenegalMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[440px] w-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500">
      Chargement de la carte du Sénégal...
    </div>
  ),
});

interface ExplorationTabProps {
  overview: OverviewResponse;
  onSimulateRegion: (region: string) => void;
}

export default function ExplorationTab({ overview, onSimulateRegion }: ExplorationTabProps) {
  const sortedRegions = [...overview.regions].sort(
    (a, b) => b.pct_annees_letalite_elevee - a.pct_annees_letalite_elevee
  );
  const [selectedRegion, setSelectedRegion] = useState<string | null>(
    sortedRegions[0]?.region ?? null
  );

  const activeRegion = sortedRegions.find((r) => r.region === selectedRegion) ?? sortedRegions[0];

  const pcaLow = overview.pca.points.filter((p) => p.y === 0);
  const pcaHigh = overview.pca.points.filter((p) => p.y === 1);

  const corrData = [...overview.correlations_spearman].sort((a, b) => a.spearman - b.spearman);

  return (
    <div className="space-y-6">
      {/* Map + Regional Ranking */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Carte interactive des 14 régions du Sénégal
              </h2>
              <p className="text-xs text-slate-500">
                Survolez ou cliquez sur une région pour consulter son historique et lancer une simulation
              </p>
            </div>
            {activeRegion && (
              <button
                type="button"
                onClick={() => onSimulateRegion(activeRegion.region)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800 cursor-pointer"
              >
                Simuler {activeRegion.region}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <SenegalMap
            regions={overview.regions}
            selectedRegion={selectedRegion}
            onSelectRegion={setSelectedRegion}
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5 flex flex-col">
          <h2 className="text-base font-bold text-slate-900">Classement régional du risque</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Trié par part d&apos;années dépassant la létalité médiane nationale
          </p>

          <div className="mt-4 flex-1 overflow-y-auto max-h-[440px] pr-1">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-slate-200 uppercase text-slate-500">
                  <th className="pb-2 font-semibold">Région</th>
                  <th className="pb-2 text-right font-semibold">% Élevé</th>
                  <th className="pb-2 text-right font-semibold">Létalité moy.</th>
                  <th className="pb-2 text-right font-semibold">Cas/an</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sortedRegions.map((r) => {
                  const isSel = r.region === selectedRegion;
                  return (
                    <tr
                      key={r.region}
                      onClick={() => setSelectedRegion(r.region)}
                      className={`cursor-pointer transition ${
                        isSel ? "bg-teal-50/90" : "hover:bg-slate-50"
                      }`}
                    >
                      <td className="py-2.5 font-semibold text-slate-900">
                        {r.region}
                        <span className="ml-1.5 font-normal text-slate-400">
                          ({r.n_observations}a)
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 font-semibold ${
                            r.pct_annees_letalite_elevee >= 70
                              ? "bg-red-100 text-red-700"
                              : r.pct_annees_letalite_elevee >= 50
                              ? "bg-orange-100 text-orange-700"
                              : r.pct_annees_letalite_elevee >= 30
                              ? "bg-amber-100 text-amber-700"
                              : "bg-teal-100 text-teal-700"
                          }`}
                        >
                          {r.pct_annees_letalite_elevee.toFixed(0)} %
                        </span>
                      </td>
                      <td className="py-2.5 text-right font-mono text-slate-700">
                        {(r.letalite_moyenne * 1000).toFixed(2)}‰
                      </td>
                      <td className="py-2.5 text-right font-mono text-slate-600">
                        {Math.round(r.cas_moyens).toLocaleString("fr-FR")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* PCA + Spearman */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                ACP — Projection des profils (PC1 &amp; PC2)
              </h2>
              <p className="text-xs text-slate-500">
                Variance expliquée : PC1 {(overview.pca.pc1_variance_expliquee * 100).toFixed(1)} % · PC2{" "}
                {(overview.pca.pc2_variance_expliquee * 100).toFixed(1)} %
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-full bg-teal-600" /> Faible (0)
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> Élevée (1)
              </span>
            </div>
          </div>

          <div className="mt-4 h-[330px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: -12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  dataKey="pc1"
                  name="PC1"
                  tick={{ fontSize: 11, fill: "#475569" }}
                />
                <YAxis
                  type="number"
                  dataKey="pc2"
                  name="PC2"
                  tick={{ fontSize: 11, fill: "#475569" }}
                />
                <ZAxis range={[45, 45]} />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const p = payload[0].payload;
                    return (
                      <div className="rounded-xl border border-slate-200 bg-white p-2.5 text-xs shadow-md">
                        <p className="font-bold text-slate-900">
                          {p.region} · {p.annee}
                        </p>
                        <p className="text-slate-600">
                          Létalité : <b>{(p.letalite * 1000).toFixed(2)}‰</b> (classe {p.y})
                        </p>
                        <p className="text-slate-500">
                          PC1: {p.pc1.toFixed(2)} · PC2: {p.pc2.toFixed(2)}
                        </p>
                      </div>
                    );
                  }}
                />
                <Scatter name="Létalité faible" data={pcaLow} fill="#0d9488" fillOpacity={0.8} />
                <Scatter name="Létalité élevée" data={pcaHigh} fill="#e11d48" fillOpacity={0.85} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Corrélations de Spearman avec la létalité
          </h2>
          <p className="text-xs text-slate-500">
            Corrélation de rang ρ (positif = évolue dans le même sens que la létalité)
          </p>
          <div className="mt-4 h-[330px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={corrData}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  type="number"
                  domain={[-0.7, 0.7]}
                  tick={{ fontSize: 11, fill: "#475569" }}
                />
                <YAxis
                  type="category"
                  dataKey="variable"
                  width={125}
                  tick={{ fontSize: 11, fill: "#334155" }}
                />
                <Tooltip
                  formatter={(v: number) => [v.toFixed(3), "Spearman ρ"]}
                  contentStyle={{ borderRadius: 12, borderColor: "#cbd5e1", fontSize: 12 }}
                />
                <Bar dataKey="spearman" radius={[4, 4, 4, 4]}>
                  {corrData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.spearman >= 0 ? "#e11d48" : "#0d9488"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
