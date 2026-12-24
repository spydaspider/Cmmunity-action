from fastapi import FastAPI
from pydantic import BaseModel, Field
from report import build_report, generate_csv
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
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
class ExportRequest(BaseModel):
    report: ReportResponse
    reviewed: bool = False

@app.post("/reports/preview", response_model=ReportResponse)
def preview_report(request: TranscriptRequest):
    return build_report(request.transcript)
@app.post("/reports/export")
def export_report(request: ExportRequest):
    if not request.reviewed:
        raise HTTPException(400, "Please review the report first")

    csv_data = generate_csv(request.report.model_dump())

    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="activity_report.csv"'}
    )