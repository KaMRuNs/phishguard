from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app import config
from app.database.db import SessionLocal, init_db
from app.routes import ai_summary, analyze, dataset, evaluation, history
from app.services import ai_service, ml_detector


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="PhishGuard API",
    description="Safe phishing URL analysis system. URLs are analysed as text and never requested.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["Content-Type"],
)

PREFIX = "/api/v1"
app.include_router(analyze.router, prefix=PREFIX, tags=["URL Analysis"])
app.include_router(ai_summary.router, prefix=PREFIX, tags=["AI Summary"])
app.include_router(dataset.router, prefix=PREFIX, tags=["Dataset"])
app.include_router(evaluation.router, prefix=PREFIX, tags=["Evaluation"])
app.include_router(history.router, prefix=PREFIX, tags=["History"])


@app.get(f"{PREFIX}/health", tags=["Health"])
def health():
    try:
        with SessionLocal() as db:
            db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False
    return {
        "status": "ok",
        "application": "PhishGuard",
        "ml_models_loaded": ml_detector.models_loaded(),
        "database_connected": db_ok,
        "ai_provider": "gemini",
        "ai_status": ai_service.ai_status(),  # no Gemini request is made
    }
