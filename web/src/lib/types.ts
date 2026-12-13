export interface HealthResponse {
  status: string;
  default_model: string;
  available_models: string[];
  seuil_letalite: number;
  seuil_decision: number;
  version: string;
}

export interface OverviewKpis {
  lignes_brutes: number;
  lignes_apres_aberrants: number;
  lignes_modelisees: number;
  n_regions: number;
  periode: { min: number; max: number };
  seuil_letalite_median: number;
  letalite_moyenne: number;
  cas_total_cumules: number;
  deces_total_cumules: number;
  positifs: number;
  negatifs: number;
  pathologies: string[];
}

export interface AnomalieSaisie {
  region: string;
  annee: number;
  variable: string;
  valeur: number;
  mediane: number;
  multiple_mediane: number;
}

export interface ValeurManquante {
  variable: string;
  manquantes: number;
  pct: number;
}

export interface RegionStat {
  region: string;
  lat: number;
  lon: number;
  n_observations: number;
  letalite_moyenne: number;
  pct_annees_letalite_elevee: number;
  cas_moyens: number;
  cas_total_cumules: number;
  mas_cas_moyens: number;
  pneumonie_cas_moyens: number;
}

export interface DistributionBin {
  bin_debut: number;
  bin_fin: number;
  effectif: number;
}

export interface SpearmanCorr {
  variable: string;
  spearman: number;
}

export interface PcaPoint {
  region: string;
  annee: number;
  letalite: number;
  y: number;
  pc1: number;
  pc2: number;
}

export interface OverviewResponse {
  kpis: OverviewKpis;
  anomalies_saisie: AnomalieSaisie[];
  valeurs_manquantes: ValeurManquante[];
  regions: RegionStat[];
  distribution_letalite: DistributionBin[];
  correlations_spearman: SpearmanCorr[];
  pca: {
    pc1_variance_expliquee: number;
    pc2_variance_expliquee: number;
    points: PcaPoint[];
  };
  nettoyage: {
    erreurs_aberrantes: number;
    sans_donnee_de_deces: number;
    sans_cas: number;
  };
}

export interface CvScoreRow {
  modele: string;
  cv_recall_mean: number;
  cv_recall_std: number;
  cv_f1_mean: number;
  cv_f1_std: number;
  cv_auc_mean: number;
  cv_auc_std: number;
}

export interface TestScoreRow {
  modele: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  roc_auc: number;
  vn: number;
  fp: number;
  fn: number;
  vp: number;
}

export interface ThresholdPoint {
  seuil: number;
  recall: number;
  precision: number;
  f1: number;
  fn: number;
  fp: number;
  vp?: number;
  vn?: number;
}

export interface RocCurve {
  fpr: number[];
  tpr: number[];
  auc: number;
}

export interface ConfusionMatrix {
  vn: number;
  fp: number;
  fn: number;
  vp: number;
}

export interface FeatureImportance {
  variable: string;
  importance: number;
}

export interface ModelsResponse {
  modele_recommande: string;
  critere_selection: string;
  scores_cv_5x5: CvScoreRow[];
  scores_test: TestScoreRow[];
  seuil_decision: number;
  seuil_letalite: number;
  points_de_fonctionnement_test: ThresholdPoint[];
  points_de_fonctionnement_oof_train: ThresholdPoint[];
  courbes_roc: Record<string, RocCurve>;
  matrices_confusion: Record<string, ConfusionMatrix>;
  importances_variables: FeatureImportance[];
}

export interface PredictRequest {
  region: string;
  mas_cas: number;
  mam_cas: number;
  diarrhee_cas: number;
  pneumonie_cas: number;
  n_deces_dispo: number;
  model?: string | null;
}

export interface PredictResponse {
  model_used: string;
  region: string;
  cas_total: number;
  part_mas: number | null;
  ratio_pneumo_mas: number | null;
  ratio_diarrhee_mas: number | null;
  probability: number;
  prediction: number;
  risk_level: "faible" | "vigilance" | "prioritaire";
  threshold_letalite: number;
  threshold_decision: number;
  recommendation: string;
  disclaimer: string;
}
