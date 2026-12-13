"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AlertTriangle, Database, MapPin, ShieldAlert, Activity } from "lucide-react";
import type { OverviewResponse } from "@/lib/types";

interface DataCardTabProps {
  overview: OverviewResponse;
}

export default function DataCardTab({ overview }: DataCardTabProps) {
  const { kpis, anomalies_saisie, valeurs_manquantes, distribution_letalite, nettoyage } = overview;

  const distData = distribution_letalite.map((b) => {
    const mid = (b.bin_debut + b.bin_fin) / 2;
    return {
      label: `${(mid * 1000).toFixed(1)}‰`,
      effectif: b.effectif,
      isHigh: mid >= kpis.seuil_letalite_median,
      range: `${(b.bin_debut * 1000).toFixed(2)}‰ – ${(b.bin_fin * 1000).toFixed(2)}‰`,
    };
  });

  const posPct = ((kpis.positifs / kpis.lignes_modelisees) * 100).toFixed(1);

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">Observations</span>
            <Database className="h-4 w-4 text-teal-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {kpis.lignes_modelisees} <span className="text-sm font-normal text-slate-500">/ {kpis.lignes_brutes} brutes</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {nettoyage.erreurs_aberrantes} aberrantes · {nettoyage.sans_donnee_de_deces} sans décès
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">Couverture</span>
            <MapPin className="h-4 w-4 text-teal-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {kpis.n_regions} régions
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Période {kpis.periode.min} – {kpis.periode.max} · {kpis.pathologies.length} pathologies
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">Seuil médian létalité</span>
            <Activity className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {kpis.seuil_letalite_median.toFixed(5)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Soit {(kpis.seuil_letalite_median * 1000).toFixed(2)} décès pour 1 000 cas
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wide">Équilibre cible</span>
            <ShieldAlert className="h-4 w-4 text-rose-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {posPct} % <span className="text-sm font-normal text-slate-500">élevée (1)</span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {kpis.positifs} élevées · {kpis.negatifs} faibles · {Math.round(kpis.cas_total_cumules).toLocaleString("fr-FR")} cas cumulés
          </p>
        </div>
      </div>

      {/* Data Card + Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900">Carte de Données (Data Card)</h2>
          <p className="mt-1 text-xs text-slate-500">
            Origine des données, construction de l&apos;indicateur et limites d&apos;interprétation.
          </p>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700">
            <li className="rounded-xl bg-slate-50 p-3">
              <span className="font-semibold text-slate-900">Granularité :</span>{" "}
              Données DSME agrégées par région et année au Sénégal ({kpis.n_regions} régions, {kpis.periode.min}–{kpis.periode.max}) sur 4 pathologies principales (<em>MAS</em>, <em>MAM</em>, <em>diarrhée</em>, <em>pneumonie</em>).
            </li>
            <li className="rounded-xl bg-slate-50 p-3">
              <span className="font-semibold text-slate-900">Construction de la cible :</span>{" "}
              <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs">y_letalite_elevee = 1</code> si létalité poolée ≥ médiane ({kpis.seuil_letalite_median.toFixed(5)}).
            </li>
            <li className="rounded-xl bg-teal-50/70 p-3 border border-teal-100">
              <span className="font-semibold text-teal-900">Zéro fuite de données :</span>{" "}
              Toutes les colonnes <code className="rounded bg-white px-1 text-xs">*_deces</code> et{" "}
              <code className="rounded bg-white px-1 text-xs">letalite</code> sont strictement exclues des variables prédictives.
            </li>
            <li className="rounded-xl bg-amber-50/70 p-3 border border-amber-100">
              <span className="font-semibold text-amber-900">Usage éthique & limites :</span>{" "}
              Échantillon agrégé modeste ({kpis.lignes_modelisees} lignes). Priorité donnée au <strong>Recall</strong> pour réduire les faux négatifs. Outil d&apos;aide à la décision uniquement.
            </li>
          </ul>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Distribution de la létalité poolée</h2>
              <p className="text-xs text-slate-500">
                Histogramme sur les {kpis.lignes_modelisees} observations (en décès pour 1 000 cas · seuil médian {(kpis.seuil_letalite_median * 1000).toFixed(2)}‰)
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-sm bg-teal-600" /> Létalité faible (0)
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-600" /> Létalité élevée (1)
              </span>
            </div>
          </div>

          <div className="mt-4 h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distData} margin={{ top: 10, right: 16, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: "#475569" }}
                  angle={-30}
                  textAnchor="end"
                  height={48}
                />
                <YAxis tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip
                  formatter={(val: number) => [`${val} observations`, "Effectif"]}
                  labelFormatter={(_label, payload) =>
                    payload?.[0]?.payload?.range ? `Tranche : ${payload[0].payload.range}` : ""
                  }
                  contentStyle={{ borderRadius: 12, borderColor: "#cbd5e1", fontSize: 12 }}
                />
                <Bar dataKey="effectif" radius={[6, 6, 0, 0]}>
                  {distData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.isHigh ? "#e11d48" : "#0d9488"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Anomalies & Missing Values */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            <h2 className="text-base font-bold text-slate-900">
              Erreurs de saisie écartées (&gt; 100 × médiane)
            </h2>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="pb-2 font-semibold">Région</th>
                  <th className="pb-2 font-semibold">Année</th>
                  <th className="pb-2 font-semibold">Variable</th>
                  <th className="pb-2 text-right font-semibold">Valeur</th>
                  <th className="pb-2 text-right font-semibold">× Médiane</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {anomalies_saisie.map((a, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-2.5 font-medium text-slate-900">{a.region}</td>
                    <td className="py-2.5 text-slate-600">{a.annee}</td>
                    <td className="py-2.5">
                      <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{a.variable}</code>
                    </td>
                    <td className="py-2.5 text-right font-mono text-rose-600 font-semibold">
                      {Math.round(a.valeur).toLocaleString("fr-FR")}
                    </td>
                    <td className="py-2.5 text-right font-mono text-slate-600">
                      ×{Math.round(a.multiple_mediane).toLocaleString("fr-FR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Audit des valeurs manquantes</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Sur les {kpis.lignes_modelisees} observations retenues — les données absentes sont imputées par la médiane.
          </p>
          <div className="mt-4 space-y-2.5">
            {valeurs_manquantes.map((m) => (
              <div key={m.variable} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <code className="font-medium text-slate-700">{m.variable}</code>
                  <span className="text-slate-600">
                    {m.manquantes} ({m.pct.toFixed(1)} %)
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-amber-500"
                    style={{ width: `${Math.min(100, m.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
