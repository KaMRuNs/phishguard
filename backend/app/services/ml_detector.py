"""Loads the saved LR and RF pipelines and predicts from the shared feature vector."""
import json
from functools import lru_cache

import joblib
import pandas as pd

from app.config import SAVED_MODELS_DIR
from app.services.feature_extractor import ML_FEATURE_NAMES, ml_features

MODEL_FILES = {"logistic_regression": "logistic_regression.joblib", "random_forest": "random_forest.joblib"}


@lru_cache(maxsize=1)
def _load():
    meta = json.loads((SAVED_MODELS_DIR / "model_metadata.json").read_text())
    if meta["feature_names"] != ML_FEATURE_NAMES:
        raise RuntimeError("Saved models were trained with a different feature set; retrain them.")
    return {name: joblib.load(SAVED_MODELS_DIR / f) for name, f in MODEL_FILES.items()}


def models_loaded() -> bool:
    try:
        _load()
        return True
    except Exception:
        return False


def predict(url: str) -> dict:
    """Return {model_name: {label, probability}} where probability = P(phishing).

    The models see only host-level features of the normalised URL (text analysis, no requests).
    """
    X = pd.DataFrame([ml_features(url)], columns=ML_FEATURE_NAMES)
    out = {}
    for name, model in _load().items():
        p = float(model.predict_proba(X)[0][1])
        out[name] = {"label": "phishing" if p >= 0.5 else "legitimate", "probability": round(p, 4)}
    return out

