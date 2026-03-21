from pydantic import BaseModel
from typing import Literal


class AnalysisResponse(BaseModel):
    risk_level: Literal["Low", "Medium", "High"]
    confidence_note: str
    reason_summary: str
    guidance: str
    disclaimer: str


class HealthResponse(BaseModel):
    status: str
    version: str


class ErrorResponse(BaseModel):
    detail: str
    disclaimer: str
