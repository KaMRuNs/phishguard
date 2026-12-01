"""Model explainability helpers: global feature importances."""
import json

import joblib

from app.config import RESULTS_DIR, SAVED_MODELS_DIR
from app.services.feature_extractor import ML_FEATURE_NAMES


def save_importances() -> dict:
    rf = joblib.load(SAVED_MODELS_DIR / "random_forest.joblib")
    imps = rf.named_steps["clf"].feature_importances_
    ranked = sorted(zip(ML_FEATURE_NAMES, map(float, imps)), key=lambda t: -t[1])
    out = {"random_forest": [{"feature": f, "importance": i} for f, i in ranked]}
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    (RESULTS_DIR / "feature_importance.json").write_text(json.dumps(out, indent=2))
    return out

