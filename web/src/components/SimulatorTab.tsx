"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Send,
  Sparkles,
} from "lucide-react";
import { postPredict } from "@/lib/api";
import type { HealthResponse, PredictResponse, RegionStat } from "@/lib/types";

interface SimulatorTabProps {
  health: HealthResponse;
  regions: RegionStat[];
  initialRegion?: string | null;
}

const MODEL_LABELS: Record<string, string> = {
  LogisticRegression: "Régression logistique ★",
  RandomForest: "Random Forest",
  GradientBoosting: "Gradient Boosting",
  VotingSoft: "Voting (soft)",
  Stacking: "Stacking",
};

const PRESETS = [
  {
    label: "Dakar · Situation habituelle",
    region: "DAKAR",
    mas_cas: 1500,
    mam_cas: 3000,
    diarrhee_cas: 1200,
    pneumonie_cas: 4500,
    n_deces_dispo: 3,
  },
  {
    label: "Tambacounda · Tension élevée",
    region: "TAMBACOUNDA",
    mas_cas: 2800,
    mam_cas: 3500,
    diarrhee_cas: 900,
    pneumonie_cas: 1400,
    n_deces_dispo: 4,
  },
  {
    label: "Ziguinchor · Sans cas MAS",
    region: "ZIGUINCHOR",
    mas_cas: 0,
    mam_cas: 1200,
    diarrhee_cas: 450,
    pneumonie_cas: 2550,
    n_deces_dispo: 2,
  },
];

export default function SimulatorTab({ health, regions, initialRegion }: SimulatorTabProps) {
  const regionNames = regions.map((r) => r.region).sort();

  const [region, setRegion] = useState<string>(
    initialRegion && regionNames.includes(initialRegion) ? initialRegion : "DAKAR"
  );
  const [model, setModel] = useState<string>(health.default_model);
  const [masCas, setMasCas] = useState<number>(1500);
  const [mamCas, setMamCas] = useState<number>(3000);
  const [diarrheeCas, setDiarrheeCas] = useState<number>(1200);
  const [pneumonieCas, setPneumonieCas] = useState<number>(4500);
  const [nDecesDispo, setNDecesDispo] = useState<number>(3);

  const [result, setResult] = useState<PredictResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialRegion && regionNames.includes(initialRegion)) {
      setRegion(initialRegion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRegion]);

  async function runPrediction(override?: {
    region: string;
    mas_cas: number;
    mam_cas: number;
    diarrhee_cas: number;
    pneumonie_cas: number;
    n_deces_dispo: number;
    model: string;
  }) {
    setLoading(true);
    setError(null);
    try {
      const payload = override ?? {
        region,
        mas_cas: masCas,
        mam_cas: mamCas,
        diarrhee_cas: diarrheeCas,
        pneumonie_cas: pneumonieCas,
        n_deces_dispo: nDecesDispo,
        model,
      };
      const res = await postPredict(payload);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible d'effectuer l'estimation.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runPrediction();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function applyPreset(p: (typeof PRESETS)[number]) {
    setRegion(p.region);
    setMasCas(p.mas_cas);
    setMamCas(p.mam_cas);
    setDiarrheeCas(p.diarrhee_cas);
    setPneumonieCas(p.pneumonie_cas);
    setNDecesDispo(p.n_deces_dispo);
    runPrediction({ ...p, model });
  }

  const pct = result ? Math.round(result.probability * 1000) / 10 : 0;

  return (
    <div className="space-y-6">
      {/* Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
          <Sparkles className="h-3.5 w-3.5 text-teal-600" /> Scénarios rapides :
        </span>
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => applyPreset(p)}
            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs transition hover:border-teal-500 hover:text-teal-800 cursor-pointer"
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runPrediction();
          }}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6 space-y-5"
        >
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Paramètres de la situation régionale
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Saisissez les volumes de cas recensés sur la période pour estimer le niveau de vigilance sanitaire.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="sim-region" className="block text-xs font-semibold text-slate-700">
                Région du Sénégal
              </label>
              <select
                id="sim-region"
                name="region"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {regionNames.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sim-model" className="block text-xs font-semibold text-slate-700">
                Modèle / Combinaison
              </label>
              <select
                id="sim-model"
                name="model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              >
                {health.available_models.map((m) => (
                  <option key={m} value={m}>
                    {MODEL_LABELS[m] ?? m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sim-mas" className="block text-xs font-semibold text-slate-700">
                Cas MAS (malnutrition sévère)
              </label>
              <input
                id="sim-mas"
                name="mas_cas"
                type="number"
                min={0}
                step={1}
                value={masCas}
                onChange={(e) => setMasCas(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sim-mam" className="block text-xs font-semibold text-slate-700">
                Cas MAM (malnutrition modérée)
              </label>
              <input
                id="sim-mam"
                name="mam_cas"
                type="number"
                min={0}
                step={1}
                value={mamCas}
                onChange={(e) => setMamCas(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sim-diarrhee" className="block text-xs font-semibold text-slate-700">
                Cas diarrhée
              </label>
              <input
                id="sim-diarrhee"
                name="diarrhee_cas"
                type="number"
                min={0}
                step={1}
                value={diarrheeCas}
                onChange={(e) => setDiarrheeCas(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sim-pneumo" className="block text-xs font-semibold text-slate-700">
                Cas pneumonie
              </label>
              <input
                id="sim-pneumo"
                name="pneumonie_cas"
                type="number"
                min={0}
                step={1}
                value={pneumonieCas}
                onChange={(e) => setPneumonieCas(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="sim-deces-dispo" className="font-semibold text-slate-700">
                Pathologies avec suivi de décès renseigné
              </label>
              <span className="rounded-md bg-teal-50 px-2 py-0.5 font-mono font-bold text-teal-800">
                {nDecesDispo} / 4
              </span>
            </div>
            <input
              id="sim-deces-dispo"
              name="n_deces_dispo"
              type="range"
              min={1}
              max={4}
              value={nDecesDispo}
              onChange={(e) => setNDecesDispo(Number(e.target.value))}
              className="mt-2 w-full accent-teal-700 cursor-pointer"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Calcul en cours...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" /> Estimer le risque régional
              </>
            )}
          </button>
        </form>

        {/* Live Result Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-6 flex flex-col justify-between space-y-5">
          {error ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              <strong>Estimation indisponible :</strong> {error}
            </div>
          ) : result ? (
            <>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-teal-600" />
                    <h2 className="text-base font-bold text-slate-900">
                      Évaluation · {result.region}
                    </h2>
                  </div>
                </div>

                {/* Probability Gauge */}
                <div className="mt-5 rounded-2xl bg-slate-50 p-5 border border-slate-100">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Probabilité de létalité élevée
                      </p>
                      <p className="mt-1 text-4xl font-extrabold tracking-tight text-slate-900">
                        {pct.toFixed(1)} %
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase ${
                        result.risk_level === "prioritaire"
                          ? "bg-rose-100 text-rose-800"
                          : result.risk_level === "vigilance"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {result.risk_level === "prioritaire" ? (
                        <AlertOctagon className="h-3.5 w-3.5" />
                      ) : result.risk_level === "vigilance" ? (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      {result.risk_level}
                    </span>
                  </div>

                  {/* Gauge bar with 40% and 60% zone markers */}
                  <div className="mt-4">
                    <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          result.risk_level === "prioritaire"
                            ? "bg-rose-600"
                            : result.risk_level === "vigilance"
                            ? "bg-amber-500"
                            : "bg-emerald-600"
                        }`}
                        style={{ width: `${Math.min(100, Math.max(2, pct))}%` }}
                      />
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-slate-700/60"
                        style={{ left: "50%" }}
                        title="Seuil de décision 0.50"
                      />
                    </div>
                    <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
                      <span>0 % (Faible)</span>
                      <span>40 %</span>
                      <span>50 % (Seuil)</span>
                      <span>60 %</span>
                      <span>100 % (Prioritaire)</span>
                    </div>
                  </div>
                </div>

                {/* Derived Features returned by API */}
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 p-3">
                    <div className="text-[11px] text-slate-500">Cas totaux</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                      {Math.round(result.cas_total).toLocaleString("fr-FR")}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3">
                    <div className="text-[11px] text-slate-500">Part MAS</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                      {result.part_mas !== null ? `${(result.part_mas * 100).toFixed(1)} %` : "N/A"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3">
                    <div className="text-[11px] text-slate-500">Pneumo / MAS</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                      {result.ratio_pneumo_mas !== null ? result.ratio_pneumo_mas.toFixed(2) : "N/A"}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3">
                    <div className="text-[11px] text-slate-500">Diarrhée / MAS</div>
                    <div className="mt-0.5 font-mono text-sm font-bold text-slate-900">
                      {result.ratio_diarrhee_mas !== null
                        ? result.ratio_diarrhee_mas.toFixed(2)
                        : "N/A"}
                    </div>
                  </div>
                </div>

                {/* Recommendation Box */}
                <div
                  className={`mt-4 rounded-xl border p-4 text-sm leading-relaxed ${
                    result.risk_level === "prioritaire"
                      ? "border-rose-200 bg-rose-50 text-rose-900"
                      : result.risk_level === "vigilance"
                      ? "border-amber-200 bg-amber-50 text-amber-900"
                      : "border-emerald-200 bg-emerald-50 text-emerald-900"
                  }`}
                >
                  <p className="font-semibold">Recommandation opérationnelle</p>
                  <p className="mt-1">{result.recommendation}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                <span>
                  Modèle : <b>{result.model_used}</b> · Seuil létalité :{" "}
                  {result.threshold_letalite.toFixed(5)}
                </span>
                <span>{result.disclaimer}</span>
              </div>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-500">
              Chargement de l&apos;estimation...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
