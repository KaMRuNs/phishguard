from pydantic import BaseModel


class AISummaryRequest(BaseModel):
    analysis_id: int


class AISummaryContent(BaseModel):
    """Structured output requested from Gemini."""
    summary: str
    risk_explanation: list[str]
    potential_impact: str
    recommendations: list[str]
