# DSME Sante - API REST d'aide a la decision

Cible : y_letalite_elevee = 1 si la letalite poolee depasse la mediane (0.00304).
Priorite metrique : Recall (reduire les faux negatifs). Modele retenu : LogisticRegression

## Contenu

    main.py                  API FastAPI
    requirements.txt         dependances
    artifacts/
      overview.json          KPIs, regions (lat/lon), distribution, Spearman, ACP
      models.json            scores CV 5x5 + test, ROC, matrices, importances
      metadata.json          seuils, features, protocole
      pipelines.pkl          les cinq pipelines ajustes sur le train
      modele_retenu.pkl      pipeline retenu seul
    data/dataset_modelise.csv   131 lignes modelisees

## Lancement local

    pip install -r requirements.txt
    uvicorn main:app --host 0.0.0.0 --port 8000

Swagger : http://localhost:8000/docs
OpenAPI : http://localhost:8000/openapi.json

## Deploiement en ligne

1. Render : nouveau Web Service, build "pip install -r requirements.txt",
   start "uvicorn main:app --host 0.0.0.0 --port $PORT".
2. Railway : railway init puis railway up, meme start.
3. Docker : FROM python:3.11-slim, COPY . /app, WORKDIR /app,
   RUN pip install -r requirements.txt,
   CMD uvicorn main:app --host 0.0.0.0 --port 8000.
4. Hugging Face Spaces : SDK Docker, meme Dockerfile.

CORS est ouvert (allow_origins=["*"]) : le frontend Next.js peut appeler l'API
depuis n'importe quelle origine.

## Endpoints

| Methode | Route | Role |
| --- | --- | --- |
| GET | /health | statut, modele par defaut, modeles disponibles |
| GET | /overview | KPIs, anomalies, regions, distribution, Spearman, ACP |
| GET | /models | scores CV 5x5 et test, ROC, matrices, importances |
| GET | /regions | liste des regions et coordonnees |
| POST | /predict | probabilite de letalite elevee et niveau de vigilance |

## POST /predict

    {
      "region": "DAKAR",
      "mas_cas": 1500, "mam_cas": 3000,
      "diarrhee_cas": 1200, "pneumonie_cas": 4500,
      "n_deces_dispo": 3
    }

Reponse obtenue sur cet exemple : probability = 0.3255, prediction = 0,
risk_level = faible.

cas_total, part_mas, ratio_pneumo_mas et ratio_diarrhee_mas sont calcules cote API.
Si mas_cas = 0, les ratios valent null et l'imputation mediane apprise sur le train
s'applique, comme a l'entrainement.

## Protocole ML

- Validation croisee repetee 5x5 sur le train uniquement pour choisir le modele.
- Test (20 %, stratifie) reserve a l'evaluation finale.
- Aucune variable *_deces ni letalite en entree : pas de fuite.
