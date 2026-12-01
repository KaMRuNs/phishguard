import json

import pandas as pd
from fastapi import APIRouter, HTTPException, Query

from app.config import PROCESSED_DIR

router = APIRouter()


@router.get("/dataset/stats")
def stats():
    f = PROCESSED_DIR / "dataset_stats.json"
    if not f.exists():
        raise HTTPException(status_code=404, detail="Dataset not processed yet. Run python -m ml.preprocessing")
    return json.loads(f.read_text())


@router.get("/dataset/preview")
def preview(limit: int = Query(10, ge=1, le=50)):
    f = PROCESSED_DIR / "features.csv"
    if not f.exists():
        raise HTTPException(status_code=404, detail="Dataset not processed yet.")
    df = pd.read_csv(f).sample(limit)
    df["URL"] = df["URL"].str.slice(0, 120)  # truncated; displayed as text only
    df["label"] = df["is_phishing"].map({1: "phishing", 0: "legitimate"})
    return {"limit": limit, "rows": df[["URL", "label", "source", "url_length", "num_dots",
                                        "subdomain_count", "url_entropy"]].to_dict("records")}
