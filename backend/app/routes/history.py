from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.database.models import Analysis

router = APIRouter()


@router.get("/history")
def list_history(limit: int = Query(50, ge=1, le=200), db: Session = Depends(get_db)):
    rows = db.scalars(select(Analysis).order_by(Analysis.id.desc()).limit(limit)).all()
    return {"items": [
        {"analysis_id": r.id, "url": r.url, "risk_level": r.risk_level,
         "created_at": r.created_at.isoformat() + "Z", "has_ai_summary": r.ai_summary is not None}
        for r in rows]}


@router.get("/history/{analysis_id}")
def get_one(analysis_id: int, db: Session = Depends(get_db)):
    r = db.get(Analysis, analysis_id)
    if not r:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return r.to_dict()


@router.delete("/history/{analysis_id}")
def delete_one(analysis_id: int, db: Session = Depends(get_db)):
    r = db.get(Analysis, analysis_id)
    if not r:
        raise HTTPException(status_code=404, detail="Analysis not found")
    db.delete(r)
    db.commit()
    return {"deleted": analysis_id}
