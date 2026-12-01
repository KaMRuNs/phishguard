"""Evaluate both models on the held-out test split. Run: python -m ml.evaluate"""
import json
import time

import joblib
import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns
from sklearn.metrics import (accuracy_score, classification_report, confusion_matrix,
                             f1_score, precision_score, recall_score)

from app.config import RESULTS_DIR, SAVED_MODELS_DIR
from ml.train import load_split

MODELS = {"logistic_regression": "lr", "random_forest": "rf"}


def main() -> None:
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    X_test, y_test = load_split("test")
    rows, reports = [], {}
    for name, short in MODELS.items():
        model = joblib.load(SAVED_MODELS_DIR / f"{name}.joblib")
        start = time.perf_counter()
        pred = model.predict(X_test)
        ms_per_sample = (time.perf_counter() - start) / len(X_test) * 1000
        cm = confusion_matrix(y_test, pred, labels=[0, 1])
        tn, fp, fn, tp = cm.ravel()
        row = {
            "model": name,
            "accuracy": accuracy_score(y_test, pred),
            "precision": precision_score(y_test, pred),
            "recall": recall_score(y_test, pred),
            "f1_score": f1_score(y_test, pred),
            "false_positive_rate": fp / (fp + tn),
            "prediction_time_ms_per_sample": ms_per_sample,
            "confusion_matrix": cm.tolist(),
            "test_rows": int(len(y_test)),
        }
        rows.append(row)
        reports[name] = {**row, "classification_report": classification_report(
            y_test, pred, target_names=["legitimate", "phishing"], output_dict=True)}

        plt.figure(figsize=(4.5, 4))
        sns.heatmap(cm, annot=True, fmt="d", cmap="Blues", cbar=False,
                    xticklabels=["legitimate", "phishing"], yticklabels=["legitimate", "phishing"])
        plt.xlabel("Predicted"); plt.ylabel("Actual"); plt.title(name.replace("_", " ").title())
        plt.tight_layout(); plt.savefig(RESULTS_DIR / f"confusion_matrix_{short}.png", dpi=150); plt.close()

    pd.DataFrame(rows).drop(columns=["confusion_matrix"]).to_csv(RESULTS_DIR / "model_comparison.csv", index=False)
    (RESULTS_DIR / "classification_report.json").write_text(json.dumps(reports, indent=2))

    # RF feature importances for explainability
    from ml.explain import save_importances
    save_importances()
    print(pd.DataFrame(rows).drop(columns=["confusion_matrix"]).to_string())


if __name__ == "__main__":
    main()
