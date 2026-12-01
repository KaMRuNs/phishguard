# PhishGuard

Local full-stack phishing URL detector. URLs are analysed **as text only** and are never opened or requested.

- **Detection:** rule-based indicators + Logistic Regression (baseline) + Random Forest on 16 host-level features (rules use all 25 URL features)
- **Explanation:** Gemini AI summarises the detector's findings (it cannot change the classification; a template fallback is used when Gemini is unavailable)
- **Stack:** React + Vite + Tailwind · FastAPI · scikit-learn · SQLite

## Setup

### Backend (Python 3.11)
```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt        # exact versions used: requirements.lock.txt
```
Edit `backend/.env`:
```
GEMINI_API_KEY=your_key      # optional; without it the template summary is used
GEMINI_MODEL=gemini-flash-lite-latest
```

### Dataset + models (already generated; rerun to reproduce)
Download the [PhiUSIIL dataset](https://archive.ics.uci.edu/dataset/967/phiusiil+phishing+url+dataset), extract the CSV to
`dataset/raw/extracted/PhiUSIIL_Phishing_URL_Dataset.csv`, then from `backend/`:
```powershell
python -m ml.preprocessing   # dedupe, label mapping, features, 70/15/15 stratified split
python -m ml.train           # saves backend/saved_models/*.joblib + metadata (random_forest.joblib is ~275 MB and not in git, so run this after cloning)
python -m ml.evaluate        # results/ (metrics, confusion matrices, importances)
```

### Notebooks
`notebooks/01`-`04` (exploration, features, training, evaluation) are saved with their outputs. To re-run them: `pip install ipykernel nbformat`, then open them in VS Code or Jupyter with the `backend/venv` kernel. They never overwrite saved models or `results/`.

### Run
```powershell
# terminal 1
cd backend; venv\Scripts\activate; uvicorn app.main:app --reload --port 8000   # docs: http://localhost:8000/docs
# terminal 2
cd frontend; npm install; npm run dev                                          # http://localhost:5173
```

### Tests
```powershell
cd backend; python -m pytest
```

## API (`/api/v1`)
`POST /analyze` · `POST /ai-summary` · `GET /dataset/stats` · `GET /dataset/preview` · `GET /evaluation` ·
`GET /history` · `GET|DELETE /history/{id}` · `GET /health`

## Results
Held-out test split (64,835 hosts): about 90.6% accuracy for both models, recall about 57%, false positive rate about 1–1.5%.
On 40 hand-written unseen URLs: 72% accuracy, with many legitimate subdomain hosts wrongly flagged.
See `results/model_comparison.csv`, `results/unseen_test.csv` and the limitations in `docs/methodology.md`.
The models are host-level (path/query ignored); the dataset also needs the Tranco list in `dataset/raw/tranco/top-1m.csv`
(download from tranco-list.eu).

More: `docs/architecture.md`, `docs/methodology.md`.
