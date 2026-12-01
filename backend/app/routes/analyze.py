from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.database.models import Analysis
from app.schemas.analysis import URLRequest
from app.services import ml_detector, rule_detector, safety_analyzer
from app.services.feature_extractor import extract_features
from app.services.url_parser import validate_url_string

router = APIRouter()


@router.post("/analyze")
def analyze(req: URLRequest, db: Session = Depends(get_db)):
    try:
        url = validate_url_string(req.url)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    if not ml_detector.models_loaded():
        raise HTTPException(status_code=503, detail="ML models are not available. Run the training pipeline.")

    features = extract_features(url)  # text analysis only; the URL is never requested
    prediction = ml_detector.predict(url)
    rules = rule_detector.detect_rules(features)
    safety = safety_analyzer.assess(prediction, rules)

    record = Analysis(
        url=url,
        risk_level=safety["risk_level"],
        result={
            "prediction": prediction,
            "rule_based": {"status": rules["status"], "triggered_rules": rules["triggered_rules"]},
            "features": features,
            "safety_assessment": safety,
        },
    )
    db.add(record)
    db.commit()
    return record.to_dict()
