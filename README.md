# DSME Santé Sénégal · Plateforme d'aide à la décision (v2)

Application web d'aide à la prise de décision en surveillance épidémiologique régionale au Sénégal (**14 régions**, **2016–2025**), avec backend API REST et interface web dédiée.

## Architecture

```
projet-sante-v2/
├── api/          # Backend REST FastAPI + modèles entraînés + Dockerfile
│   ├── main.py
│   ├── requirements.txt
│   ├── Dockerfile
│   └── artifacts/ (overview.json, models.json, metadata.json, pipelines.pkl)
├── web/          # Application web Next.js (App Router, TypeScript, Tailwind)
│   └── src/app/api/backend/[...path]/route.ts
└── render.yaml   # Configuration de déploiement Render pour l'API
```

## Endpoints de l'API (`api/`)
- `GET /` — Métadonnées du service
- `GET /health` — Statut, modèle retenu (`LogisticRegression`), liste des 5 modèles disponibles
- `GET /overview` — KPIs, anomalies de saisie, audit manquants, 14 régions (lat/lon), distribution, Spearman, ACP
- `GET /models` — Tableau comparatif CV 5×5 + Test, courbes ROC, matrices de confusion, seuils de décision, importances
- `POST /predict` — Estimation de probabilité en direct (calcul automatique des ratios dérivés + gestion `mas_cas = 0`)

## Lancement en local

### 1. Démarrer l'API FastAPI (port 8000)
```bash
cd api
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```
Documentation Swagger : `http://127.0.0.1:8000/docs`

### 2. Démarrer le frontend Next.js (port 3000)
```bash
cd web
npm install
npm run dev
```
Ouvrir `http://localhost:3000` (le proxy `/api/backend/*` pointe par défaut vers `http://127.0.0.1:8000`).

## Déploiement en ligne gratuit

### Étape 1 — Backend FastAPI sur Render
1. Poussez ce dépôt sur GitHub (nouveau repo dédié, ex. `dsme-sante-v2`).
2. Sur [render.com](https://render.com) → **New +** → **Blueprint** → sélectionnez le dépôt (Render lit `render.yaml` automatiquement et déploie `api/Dockerfile`).
3. Récupérez l'URL publique générée (ex. `https://dsme-sante-api.onrender.com`) et vérifiez `/health` et `/docs`.

### Étape 2 — Frontend Next.js sur Vercel
1. Sur [vercel.com](https://vercel.com) → **Add New Project** → importez le même dépôt GitHub.
2. Définissez **Root Directory** = `web`.
3. Ajoutez la variable d'environnement :
   - `API_URL` = `https://dsme-sante-api.onrender.com` (sans slash final)
4. Cliquez sur **Deploy**.

## Comparaison avec la v1 (Streamlit)

| Critère | v1 · Streamlit | v2 · Web + API REST |
|---|---|---|
| Architecture | Monolithe Python | Découplée (UI légère ↔ API REST réutilisable) |
| Lignes modélisées | 133 (seuil 0,00371) | 131 (seuil 0,00304) |
| Modèle retenu (CV 5×5) | Régression logistique | Régression logistique (Recall Test 85,7 %, 2 FN) |
| Cartographie | Plotly MapLibre | Leaflet + OpenStreetMap interactif |
| Démarrage / Réactivité | Cold start Python | Frontend instantané + réponses API en quelques ms |
