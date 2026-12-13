"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  BarChart3,
  Cpu,
  Database,
  Map as MapIcon,
  RefreshCw,
  Stethoscope,
  WifiOff,
} from "lucide-react";
import { getHealth, getModels, getOverview } from "@/lib/api";
import type { HealthResponse, ModelsResponse, OverviewResponse } from "@/lib/types";
import DataCardTab from "./DataCardTab";
import ExplorationTab from "./ExplorationTab";
import ModelsTab from "./ModelsTab";
import SimulatorTab from "./SimulatorTab";

type TabKey = "datacard" | "exploration" | "models" | "simulator";

const TABS: { key: TabKey; label: string; icon: typeof Database }[] = [
  { key: "datacard", label: "1. Carte de données", icon: Database },
  { key: "exploration", label: "2. Carte & Exploration", icon: MapIcon },
  { key: "models", label: "3. Modèles & Combinaison", icon: BarChart3 },
  { key: "simulator", label: "4. Simulateur régional", icon: Cpu },
];

export default function DashboardShell() {
  const [activeTab, setActiveTab] = useState<TabKey>("datacard");
  const [simRegion, setSimRegion] = useState<string | null>(null);

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [models, setModels] = useState<ModelsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const [h, o, m] = await Promise.all([getHealth(), getOverview(), getModels()]);
      setHealth(h);
      setOverview(o);
      setModels(m);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible de charger les données pour le moment. Réessayez dans quelques instants."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function handleSimulateRegion(region: string) {
    setSimRegion(region);
    setActiveTab("simulator");
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs">
                <Stethoscope className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
                  DSME Santé Sénégal · Aide à la décision
                </h1>
                <p className="text-xs text-slate-500">
                  Suivi épidémiologique régional · Aide à la décision sanitaire
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {health ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Données à jour
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
                  <Activity className="h-3.5 w-3.5" />
                  {loading ? "Chargement..." : "Hors ligne"}
                </span>
              )}
              <button
                type="button"
                onClick={loadAll}
                title="Actualiser"
                className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="-mb-px flex gap-1 overflow-x-auto pb-0">
            {TABS.map(({ key, label, icon: Icon }) => {
              const active = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveTab(key)}
                  className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition cursor-pointer ${
                    active
                      ? "border-teal-700 text-teal-800"
                      : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {loading && !overview ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 text-center shadow-xs">
            <RefreshCw className="h-8 w-8 animate-spin text-teal-600" />
            <p className="mt-4 text-sm font-semibold text-slate-800">
              Chargement des données épidémiologiques...
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Préparation des indicateurs régionaux et des modèles
            </p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs">
            <WifiOff className="mx-auto h-10 w-10 text-rose-500" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              Service momentanément indisponible
            </h2>
            <p className="mx-auto mt-1 max-w-xl text-sm text-slate-600">{error}</p>
            <button
              type="button"
              onClick={loadAll}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" /> Réessayer
            </button>
          </div>
        ) : health && overview && models ? (
          <>
            {activeTab === "datacard" && <DataCardTab overview={overview} />}
            {activeTab === "exploration" && (
              <ExplorationTab overview={overview} onSimulateRegion={handleSimulateRegion} />
            )}
            {activeTab === "models" && <ModelsTab models={models} />}
            {activeTab === "simulator" && (
              <SimulatorTab
                health={health}
                regions={overview.regions}
                initialRegion={simRegion}
              />
            )}
          </>
        ) : null}
      </main>

      <footer className="border-t border-slate-200 bg-white py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:px-6 lg:px-8">
          <span>DSME · Surveillance épidémiologique — Sénégal (2016–2025)</span>
          <span>Outil d&apos;aide à la décision · La décision finale reste aux équipes de santé</span>
        </div>
      </footer>
    </div>
  );
}
