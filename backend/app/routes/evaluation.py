import json

from fastapi import APIRouter, HTTPException

from app.config import RESULTS_DIR

router = APIRouter()


@router.get("/evaluation")
def evaluation():
    f = RESULTS_DIR / "classification_report.json"
    if not f.exists():
        raise HTTPException(status_code=404, detail="No evaluation results. Run python -m ml.evaluate")
    reports = json.loads(f.read_text())
    models = {}
    for name, r in reports.items():
        models[name] = {k: r[k] for k in (
            "accuracy", "precision", "recall", "f1_score", "false_positive_rate",
            "prediction_time_ms_per_sample", "confusion_matrix", "test_rows")}
    imp = RESULTS_DIR / "feature_importance.json"
    return {"models": models, "feature_importance": json.loads(imp.read_text())["random_forest"] if imp.exists() else []}
