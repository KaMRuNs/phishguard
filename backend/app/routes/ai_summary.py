from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.db import get_db
from app.database.models import Analysis
from app.schemas.ai_summary import AISummaryRequest
from app.services import ai_service

router = APIRouter()


@router.post("/ai-summary")
def ai_summary(req: AISummaryRequest, db: Session = Depends(get_db)):
    record = db.get(Analysis, req.analysis_id)
    if not record:
        raise HTTPException(status_code=404, detail="Analysis not found")
    summary = ai_service.generate_summary(record.to_dict())
    record.ai_summary = summary
    db.commit()
    return summary
