from datetime import datetime, timezone

from sqlalchemy import JSON, DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database.db import Base


class Analysis(Base):
    __tablename__ = "analyses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    url: Mapped[str] = mapped_column(String(2048))
    risk_level: Mapped[str] = mapped_column(String(16))
    result: Mapped[dict] = mapped_column(JSON)  # prediction, rule_based, features, safety_assessment
    ai_summary: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self) -> dict:
        return {
            "analysis_id": self.id,
            "url": self.url,
            **self.result,
            "risk_level": self.risk_level,
            "ai_summary": self.ai_summary,
            "created_at": self.created_at.isoformat() + "Z" if self.created_at else None,
        }
