from fastapi import FastAPI
from pydantic import BaseModel, Field
from report import build_report
app = FastAPI()


@app.get("/")
def home():
    return {"message": "Community Action API is running"}
class TranscriptRequest(BaseModel):
    transcript: str = Field(min_length=1, max_length=5000)
class ReportResponse(BaseModel):
    visits: int | None
    volunteers: int | None
    follow_up: str | None

@app.post("/reports/preview", response_model=ReportResponse)
def preview_report(request: TranscriptRequest):
    return build_report(request.transcript)