"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Award, CheckCircle2, Sliders } from "lucide-react";
import type { ModelsResponse } from "@/lib/types";

interface ModelsTabProps {
  models: ModelsResponse;
}

const MODEL_COLORS: Record<string, string> = {
  LogisticRegression: "#0d9488",
  RandomForest: "#2563eb",
  GradientBoosting: "#d97706",
  VotingSoft: "#7c3aed",
  Stacking: "#e11d48",
};

const MODEL_LABELS: Record<string, string> = {
  LogisticRegression: "Régression logistique",
  RandomForest: "Random Forest",
  GradientBoosting: "Gradient Boosting",
  VotingSoft: "Voting (soft)",
  Stacking: "Stacking",
};

export default function ModelsTab({ models }: ModelsTabProps) {
  const modelKeys = Object.keys(models.matrices_confusion);
  const [selectedModel, setSelectedModel] = useState<string>(models.modele_recommande);

  // Merge CV + Test scores by model name
  const testMap = new Map(models.scores_test.map((t) => [t.modele, t]));
  const combinedRows = models.scores_cv_5x5.map((cv) => ({
    cv,
    test: testMap.get(cv.modele),
  }));

  // Interpolate ROC curves onto a common FPR grid [0, 0.05, ..., 1.0] for clean multi-line Recharts plotting
  const rocGrid = Array.from({ length: 21 }, (_, i) => Number((i * 0.05).toFixed(2)));
  const rocChartData = rocGrid.map((x) => {
    const point: Record<string, number> = { fpr: x, random: x };
    for (const [name, curve] of Object.entries(models.courbes_roc)) {
      let bestTpr = 0;
      for (let i = 0; i < curve.fpr.length; i++) {
        if (curve.fpr[i] <= x + 1e-9) {
          bestTpr = Math.max(bestTpr, curve.tpr[i]);
        }
      }
      point[name] = Number(bestTpr.toFixed(3));
    }
    return point;
  });

  const cm = models.matrices_confusion[selectedModel];
  const topImportances = models.importances_variables.slice(0, 10).map((item) => ({
    variable: item.variable.replace(/^num__|^cat__/, ""),
    importance: Number((item.importance * 100).toFixed(1)),
  }));

  const thresholdData = models.points_de_fonctionnement_test.map((p) => ({
    seuil: p.seuil.toFixed(2),
    Recall: Number((p.recall * 100).toFixed(1)),
    Precision: Number((p.precision * 100).toFixed(1)),
    F1: Number((p.f1 * 100).toFixed(1)),
    FN: p.fn,
    FP: p.fp,
  }));

  return (
    <div className="space-y-6">
      {/* Proposal Banner */}
      <div className="rounded-2xl border border-teal-200 bg-gradient-to-r from-teal-50 via-white to-emerald-50 p-5 shadow-xs">
        <div className="flex flex-wrap items-start gap-3">
          <div className="rounded-xl bg-teal-700 p-2.5 text-white">
            <Award className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Modèle recommandé : {MODEL_LABELS[models.modele_recommande] ?? models.modele_recommande}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                <CheckCircle2 className="h-3.5 w-3.5" /> Sélectionné sur CV 5×5 (Train seul)
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-700">
              Critère : <strong>{models.critere_selection}</strong>. Ce protocole évite de sur-ajuster
              sur les 27 observations du test et privilégie le <strong>Recall</strong> pour limiter les alertes manquées (faux négatifs).
            </p>
          </div>
        </div>
      </div>

      {/* Unified Comparison Table (CV 5x5 + Test) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">
          Tableau comparatif consolidé : Validation croisée 5×5 (Train) &amp; Test final (n = 27)
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Les modèles individuels et combinaisons (Voting, Stacking) évalués avec le même split stratifié.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                <th className="pb-3 font-semibold">Modèle</th>
                <th className="pb-3 text-right font-semibold">Recall CV</th>
                <th className="pb-3 text-right font-semibold">F1 CV</th>
                <th className="pb-3 text-right font-semibold">AUC CV</th>
                <th className="pb-3 text-right font-semibold">Recall Test</th>
                <th className="pb-3 text-right font-semibold">F1 Test</th>
                <th className="pb-3 text-right font-semibold">AUC Test</th>
                <th className="pb-3 text-right font-semibold">FN</th>
                <th className="pb-3 text-right font-semibold">FP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {combinedRows.map(({ cv, test }) => {
                const isRec = cv.modele === models.modele_recommande;
                return (
                  <tr
                    key={cv.modele}
                    onClick={() => setSelectedModel(cv.modele)}
                    className={`cursor-pointer transition ${
                      isRec ? "bg-teal-50/60" : "hover:bg-slate-50"
                    }`}
                  >
                    <td className="py-3 font-semibold text-slate-900">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: MODEL_COLORS[cv.modele] ?? "#475569" }}
                        />
                        {MODEL_LABELS[cv.modele] ?? cv.modele}
                        {isRec && (
                          <span className="rounded-full bg-teal-700 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                            Retenu
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 text-right font-mono font-semibold text-teal-800">
                      {(cv.cv_recall_mean * 100).toFixed(1)} %
                      <span className="block text-[10px] font-normal text-slate-400">
                        ±{(cv.cv_recall_std * 100).toFixed(1)}
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono text-slate-700">
                      {(cv.cv_f1_mean * 100).toFixed(1)} %
                    </td>
                    <td className="py-3 text-right font-mono text-slate-700">
                      {cv.cv_auc_mean.toFixed(3)}
                    </td>
                    <td className="py-3 text-right font-mono font-semibold text-slate-900">
                      {test ? `${(test.recall * 100).toFixed(1)} %` : "—"}
                    </td>
                    <td className="py-3 text-right font-mono text-slate-700">
                      {test ? `${(test.f1 * 100).toFixed(1)} %` : "—"}
                    </td>
                    <td className="py-3 text-right font-mono text-slate-700">
                      {test ? test.roc_auc.toFixed(3) : "—"}
                    </td>
                    <td className="py-3 text-right">
                      {test ? (
                        <span
                          className={`inline-block rounded-md px-2 py-0.5 font-mono text-xs font-bold ${
                            test.fn <= 2
                              ? "bg-emerald-100 text-emerald-800"
                              : test.fn <= 3
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {test.fn}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3 text-right font-mono text-slate-600">
                      {test ? test.fp : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ROC Curves + Confusion Matrix */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900">Courbes ROC comparatives (Test)</h2>
          <p className="text-xs text-slate-500">
            Taux de vrais positifs (Recall) en fonction du taux de faux positifs
          </p>
          <div className="mt-4 h-[330px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rocChartData} margin={{ top: 10, right: 16, left: -10, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="fpr"
                  type="number"
                  domain={[0, 1]}
                  tick={{ fontSize: 11, fill: "#475569" }}
                />
                <YAxis
                  type="number"
                  domain={[0, 1]}
                  tick={{ fontSize: 11, fill: "#475569" }}
                />
                <Tooltip
                  contentStyle={{ borderRadius: 12, borderColor: "#cbd5e1", fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                {Object.entries(models.courbes_roc).map(([name, curve]) => (
                  <Line
                    key={name}
                    type="stepAfter"
                    dataKey={name}
                    name={`${MODEL_LABELS[name] ?? name} (AUC ${curve.auc.toFixed(3)})`}
                    stroke={MODEL_COLORS[name] ?? "#475569"}
                    strokeWidth={name === selectedModel ? 3 : 1.8}
                    dot={false}
                  />
                ))}
                <Line
                  type="linear"
                  dataKey="random"
                  name="Aléatoire"
                  stroke="#94a3b8"
                  strokeDasharray="5 5"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">Matrice de confusion</h2>
              <p className="text-xs text-slate-500">Jeu de test (n = 27 observations)</p>
            </div>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-teal-600 focus:outline-none"
            >
              {modelKeys.map((k) => (
                <option key={k} value={k}>
                  {MODEL_LABELS[k] ?? k}
                </option>
              ))}
            </select>
          </div>

          {cm && (
            <div className="mt-6">
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div />
                <div className="font-semibold text-slate-500 pb-1">Prédit Faible (0)</div>
                <div className="font-semibold text-slate-500 pb-1">Prédit Élevé (1)</div>

                <div className="flex items-center justify-end pr-2 font-semibold text-slate-500">
                  Réel Faible (0)
                </div>
                <div className="rounded-xl border border-teal-200 bg-teal-50 p-5">
                  <div className="text-2xl font-bold text-teal-900">{cm.vn}</div>
                  <div className="mt-1 text-[11px] text-teal-700">Vrais Négatifs (VN)</div>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
                  <div className="text-2xl font-bold text-amber-900">{cm.fp}</div>
                  <div className="mt-1 text-[11px] text-amber-700">Faux Positifs (FP)</div>
                </div>

                <div className="flex items-center justify-end pr-2 font-semibold text-slate-500">
                  Réel Élevé (1)
                </div>
                <div className="rounded-xl border border-rose-300 bg-rose-50 p-5">
                  <div className="text-2xl font-bold text-rose-800">{cm.fn}</div>
                  <div className="mt-1 text-[11px] font-semibold text-rose-700">
                    Faux Négatifs (FN)
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                  <div className="text-2xl font-bold text-emerald-900">{cm.vp}</div>
                  <div className="mt-1 text-[11px] text-emerald-700">Vrais Positifs (VP)</div>
                </div>
              </div>
              <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                En surveillance sanitaire, les <strong>Faux Négatifs (FN)</strong> représentent des
                contextes à forte létalité non détectés. Cliquez sur une ligne du tableau ci-dessus
                pour inspecter n&apos;importe quel modèle.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Threshold Sensitivity + Feature Importances */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-teal-600" />
            <h2 className="text-base font-bold text-slate-900">
              Sensibilité au seuil de décision (Modèle retenu)
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Compromis Recall / Précision sur le test selon le seuil de probabilité (ex. 0,30 → 1 seul FN)
          </p>
          <div className="mt-4 h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={thresholdData} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="seuil" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: "#475569" }} />
                <Tooltip
                  contentStyle={{ borderRadius: 12, borderColor: "#cbd5e1", fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Recall" fill="#0d9488" radius={[4, 4, 0, 0]} />
                <Bar dataKey="F1" fill="#2563eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Precision" fill="#94a3b8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Top 10 des variables les plus influentes
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Importance relative (%) dans la séparation des profils régionaux
          </p>
          <div className="mt-4 h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={[...topImportances].reverse()}
                layout="vertical"
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" unit="%" tick={{ fontSize: 11, fill: "#475569" }} />
                <YAxis
                  type="category"
                  dataKey="variable"
                  width={130}
                  tick={{ fontSize: 11, fill: "#334155" }}
                />
                <Tooltip
                  formatter={(v: number) => [`${v} %`, "Importance"]}
                  contentStyle={{ borderRadius: 12, borderColor: "#cbd5e1", fontSize: 12 }}
                />
                <Bar dataKey="importance" fill="#0f766e" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
