"""
DSME Sante - Senegal | API REST d'aide a la decision
=====================================================
Cible : y_letalite_elevee = 1 si letalite poolee >= mediane
Priorite metier : RECALL (reduire les faux negatifs).

Lancement :
    pip install -r requirements.txt
    uvicorn main:app --host 0.0.0.0 --port 8000

Documentation interactive : /docs   |   Schema OpenAPI : /openapi.json
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Optional

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

BASE = Path(__file__).resolve().parent
ART = BASE / "artifacts"

OVERVIEW = json.loads((ART / "overview.json").read_text(encoding="utf-8"))
MODELS = json.loads((ART / "models.json").read_text(encoding="utf-8"))
META = json.loads((ART / "metadata.json").read_text(encoding="utf-8"))

DEFAULT_MODEL = META["modele_retenu"]
NUM_FEATURES = META["num_features"]
CAT_FEATURES = META["cat_features"]
SEUIL_LETALITE = META["seuil_letalite"]
SEUIL_PREDICTION = META["seuil_prediction"]
BANDES = META["bandes_risque"]

PIPELINES = {}
_bundle = ART / "pipelines.pkl"
if _bundle.exists():
    PIPELINES = dict(joblib.load(_bundle))
for f in sorted(ART.glob("model_*.pkl")):
    PIPELINES.setdefault(f.stem[len("model_"):], joblib.load(f))
if DEFAULT_MODEL not in PIPELINES:
    raise RuntimeError("Le modele retenu %s est absent des artefacts." % DEFAULT_MODEL)

REGIONS = [r["region"] for r in OVERVIEW["regions"]]

app = FastAPI(
    title="DSME Sante - API d'aide a la decision",
    version=META["version"],
    description=(
        "API d'aide a la decision sur la letalite des maladies infantiles au Senegal "
        "(2015-2025). Priorite au recall : le modele cherche a reduire les faux negatifs. "
        "Sortie = probabilite de letalite elevee et niveau de vigilance. "
        "Ce n'est pas une decision medicale automatique."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictRequest(BaseModel):
    region: str = Field(..., description="Region du Senegal, ex. DAKAR")
    mas_cas: float = Field(..., ge=0, description="Cas de malnutrition aigue severe")
    mam_cas: float = Field(..., ge=0, description="Cas de malnutrition aigue moderee")
    diarrhee_cas: float = Field(..., ge=0, description="Cas de diarrhee")
    pneumonie_cas: float = Field(..., ge=0, description="Cas de pneumonie")
    n_deces_dispo: int = Field(..., ge=1, le=4,
                               description="Nombre de pathologies avec donnee de deces (1 a 4)")
    model: Optional[str] = Field(None, description="Modele a utiliser ; par defaut le recommande")


def derive_features(mas, mam, dia, pne):
    """Variables derivees calculees cote API ; divisions par zero neutralisees."""
    total = mas + mam + dia + pne
    def proportion(num, den):
        return (num / den) if den != 0 else None
    return {
        "cas_total": total,
        "part_mas": proportion(mas, total),
        "ratio_pneumo_mas": proportion(pne, mas),
        "ratio_diarrhee_mas": proportion(dia, mas),
    }


def risk_level(p):
    if p < BANDES["faible_max"]:
        return "faible"
    if p < BANDES["vigilance_max"]:
        return "vigilance"
    return "prioritaire"


RECOMMANDATIONS = {
    "faible": (
        "Létalité estimée sous la médiane historique nationale. Maintenir la surveillance "
        "de routine et la saisie des données."
    ),
    "vigilance": (
        "Létalité estimée proche de la médiane : vérifier la qualité de la saisie (cas, décès) "
        "et suivre l'évolution sur les 2 à 4 prochaines périodes."
    ),
    "prioritaire": (
        "Létalité estimée au-dessus de la médiane nationale : examiner les ruptures d'intrants, "
        "la disponibilité des référents et la complétude des données de décès. "
        "Le score signale un besoin de revue, il ne déclenche aucune décision automatique."
    ),
}


@app.get("/", tags=["systeme"])
def root():
    return {
        "service": "DSME Sante Senegal API",
        "version": META["version"],
        "docs": "/docs",
        "endpoints": ["/health", "/overview", "/models", "/regions", "/predict"],
    }


@app.get("/health", tags=["systeme"])
def health():
    return {
        "status": "ok",
        "default_model": DEFAULT_MODEL,
        "available_models": sorted(PIPELINES.keys()),
        "seuil_letalite": SEUIL_LETALITE,
        "seuil_decision": SEUIL_PREDICTION,
        "version": META["version"],
    }


@app.get("/overview", tags=["donnees"])
def overview():
    return OVERVIEW


@app.get("/models", tags=["donnees"])
def models():
    return MODELS


@app.get("/regions", tags=["donnees"])
def regions():
    return {"count": len(REGIONS), "regions": REGIONS,
            "details": {r["region"]: {"lat": r["lat"], "lon": r["lon"],
                                      "n_observations": r["n_observations"]}
                        for r in OVERVIEW["regions"]}}


@app.post("/predict", tags=["prediction"])
def predict(req: PredictRequest):
    name = req.model or DEFAULT_MODEL
    if name not in PIPELINES:
        raise HTTPException(
            status_code=400,
            detail="Modele inconnu : %s. Disponibles : %s" % (name, sorted(PIPELINES.keys())),
        )
    region = req.region.strip().upper()
    if region not in REGIONS:
        raise HTTPException(
            status_code=400,
            detail="Region inconnue : %s. Regions valides : %s" % (region, REGIONS),
        )

    d = derive_features(req.mas_cas, req.mam_cas, req.diarrhee_cas, req.pneumonie_cas)
    row = pd.DataFrame([{
        "cas_total": d["cas_total"],
        "part_mas": d["part_mas"],
        "ratio_pneumo_mas": d["ratio_pneumo_mas"],
        "ratio_diarrhee_mas": d["ratio_diarrhee_mas"],
        "n_deces_dispo": req.n_deces_dispo,
        "region": region,
    }], columns=NUM_FEATURES + CAT_FEATURES)

    proba = float(PIPELINES[name].predict_proba(row)[0, 1])
    level = risk_level(proba)

    return {
        "model_used": name,
        "region": region,
        "cas_total": d["cas_total"],
        "part_mas": d["part_mas"],
        "ratio_pneumo_mas": d["ratio_pneumo_mas"],
        "ratio_diarrhee_mas": d["ratio_diarrhee_mas"],
        "probability": round(proba, 4),
        "prediction": int(proba >= SEUIL_PREDICTION),
        "risk_level": level,
        "threshold_letalite": SEUIL_LETALITE,
        "threshold_decision": SEUIL_PREDICTION,
        "recommendation": RECOMMANDATIONS[level],
        "disclaimer": (
            "Outil d'aide à la décision. La probabilité estimée ne remplace pas "
            "l'évaluation des équipes de santé."
        ),
    }
