from fastapi import FastAPI, HTTPException, UploadFile, File, Query
from fastapi.responses import Response
from pydantic import BaseModel, Field
from io import BytesIO
from datetime import date

from report import build_report, generate_csv, generate_monthly_csv
from transcribe import transcribe_audio
from database import save_report, get_reports, delete_report

app = FastAPI()


class TranscriptRequest(BaseModel):
    transcript: str = Field(min_length=1, max_length=5000)


class ReportResponse(BaseModel):
    visits: int | None = Field(ge=0)
    volunteers: int | None = Field(ge=0)
    follow_up: str | None
    activity_name: str | None = Field(default=None, max_length=120)
    activity_date: date | None = None
    volunteer_hours: float | None = Field(default=None, ge=0)
    activity_summary: str | None = Field(default=None, max_length=2000)
    outcome: str | None = Field(default=None, max_length=2000) 


class TranscriptionResponse(BaseModel):
    transcript: str
    report: ReportResponse


class ExportRequest(BaseModel):
    report: ReportResponse
    reviewed: bool = False


@app.get("/")
def home():
    return {"message": "Community Action API is running"}


@app.post("/reports/transcribe", response_model=TranscriptionResponse)
def transcribe_report(audio: UploadFile = File(...)):
    data = audio.file.read(10 * 1024 * 1024 + 1)

    if not data or len(data) > 10 * 1024 * 1024:
        raise HTTPException(400, "Upload an audio file under 10 MB")

    transcript = transcribe_audio(BytesIO(data))

    return {
        "transcript": transcript,
        "report": build_report(transcript)
    }


@app.post("/reports/preview", response_model=ReportResponse)
def preview_report(request: TranscriptRequest):
    return build_report(request.transcript)


@app.post("/reports/save", status_code=201)
def create_report(request: ExportRequest):
    if not request.reviewed:
        raise HTTPException(400, "Please review the report first")

    report_id = save_report(request.report.model_dump(mode="json"))

    return {
        "id": report_id,
        "message": "Report saved successfully"
    }


@app.get("/reports")
def list_reports():
    return get_reports()


@app.delete("/reports/{report_id}")
def remove_report(report_id: int):
    if not delete_report(report_id):
        raise HTTPException(404, "Report not found")

    return {"message": "Report deleted successfully"}


@app.post("/reports/export")
def export_report(request: ExportRequest):
    if not request.reviewed:
        raise HTTPException(400, "Please review the report first")

    csv_data = generate_csv(request.report.model_dump(mode="json"))

    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={
            "Content-Disposition": 'attachment; filename="activity_report.csv"'
        }
    )


# Export all reports for a selected month
@app.get("/reports/monthly-export")
def monthly_export(
    month: str = Query(pattern=r"^\d{4}-(0[1-9]|1[0-2])$")
):
    reports = [
        report for report in get_reports()
        if (report.get("activity_date") or "").startswith(month + "-")
    ]

    csv_data = generate_monthly_csv(reports)

    return Response(
        content=csv_data,
        media_type="text/csv",
        headers={
            "Content-Disposition": f'attachment; filename="monthly-report-{month}.csv"'
        }
    )