"""Train Logistic Regression (baseline) and Random Forest. Run: python -m ml.train"""
import json
from datetime import datetime, timezone

import joblib
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from app.config import PROCESSED_DIR, SAVED_MODELS_DIR
from app.services.feature_extractor import FEATURE_VERSION, ML_FEATURE_NAMES

SEED = 42


def load_split(name: str):
    df = pd.read_csv(PROCESSED_DIR / "features.csv")
    d = df[df["split"] == name]
    return d[ML_FEATURE_NAMES], d["is_phishing"]


def main() -> None:
    X_train, y_train = load_split("train")
    SAVED_MODELS_DIR.mkdir(parents=True, exist_ok=True)

    # scaler is fit only on the training split (inside the pipeline)
    lr = Pipeline([
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(max_iter=1000, random_state=SEED)),
    ])
    rf = Pipeline([
        ("clf", RandomForestClassifier(n_estimators=200, max_depth=None, n_jobs=-1, random_state=SEED)),
    ])
    lr.fit(X_train, y_train)
    rf.fit(X_train, y_train)

    joblib.dump(lr, SAVED_MODELS_DIR / "logistic_regression.joblib")
    joblib.dump(rf, SAVED_MODELS_DIR / "random_forest.joblib")

    meta = {
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "feature_extractor_version": FEATURE_VERSION,
        "feature_names": ML_FEATURE_NAMES,
        "input": "host-level features of https://host (www stripped); path/query/scheme ignored",
        "label_convention": {"phishing": 1, "legitimate": 0},
        "train_rows": int(len(X_train)),
        "random_state": SEED,
    }
    (SAVED_MODELS_DIR / "model_metadata.json").write_text(json.dumps(meta, indent=2))
    print("Saved models to", SAVED_MODELS_DIR)


if __name__ == "__main__":
    main()

