from fastapi import FastAPI
from pydantic import BaseModel, Field
from report import build_report, generate_csv
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from fastapi import UploadFile, File
from transcribe import transcribe_audio
from io import BytesIO
from database import save_report, get_reports 
app = FastAPI()


@app.get("/")
def home():
    return {"message": "Community Action API is running"}

class TranscriptRequest(BaseModel):
    transcript: str = Field(min_length=1, max_length=5000)
class ReportResponse(BaseModel):
    visits: int | None = Field(ge=0)
    volunteers: int | None = Field(ge=0)
    follow_up: str | None
    activity_name: str | None = Field(default=None, max_length=120)
class TranscriptionResponse(BaseModel):
    transcript: str
    report: ReportResponse
class ExportRequest(BaseModel):
    report: ReportResponse
    reviewed: bool = False
    #save reports
@app.post("/reports/save", status_code=201)
def create_report(request: ExportRequest):
    if not request.reviewed:
        raise HTTPException(400, "Please review the report first")

    report_id = save_report(request.report.model_dump())

    return {
        "id": report_id,
        "message": "Report saved successfully"
    }
#get reports
@app.get("/reports")
def list_reports():
    return get_reports()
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