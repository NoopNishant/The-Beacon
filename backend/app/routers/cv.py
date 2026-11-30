from typing import Optional
from fastapi import APIRouter, File, Form, HTTPException, Request, UploadFile

from app.schemas import CVIngestResponse
from app.services.cv_pipeline import process_cv_ingest

router = APIRouter()


@router.post("/ingest", response_model=CVIngestResponse)
async def ingest_note(
    request: Request,
    file: Optional[UploadFile] = File(default=None),
    raw_text: Optional[str] = Form(default=None),
    title: Optional[str] = Form(default=None),
):
    file_bytes: Optional[bytes] = None
    filename: Optional[str] = None

    if file is not None and file.filename:
        file_bytes = await file.read()
        filename = file.filename

    if not file_bytes and (not raw_text or not raw_text.strip()):
        raise HTTPException(
            status_code=400,
            detail="Provide either an image/PDF file or non-empty raw_text.",
        )

    base_url = str(request.base_url).rstrip("/")

    try:
        return process_cv_ingest(
            file_bytes=file_bytes,
            filename=filename,
            raw_text=raw_text,
            title=title,
            base_url=base_url,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
