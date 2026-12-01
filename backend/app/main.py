from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

try:
    import truststore

    truststore.inject_into_ssl()
except Exception:
    pass

from app.config import settings
from app.routers import cv, nlp, search, orchestrator

app = FastAPI(title="The Beacon API", version="0.1.0")

origins = [o.strip() for o in settings.cors_origins.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

storage_dir = Path(__file__).resolve().parent.parent / "storage"
diagrams_dir = storage_dir / "diagrams"
diagrams_dir.mkdir(parents=True, exist_ok=True)
app.mount("/storage", StaticFiles(directory=str(storage_dir)), name="storage")

app.include_router(cv.router, prefix="/api/cv", tags=["cv"])
app.include_router(nlp.router, prefix="/api/nlp", tags=["nlp"])
app.include_router(search.router, prefix="/api/search", tags=["search"])
app.include_router(orchestrator.router, prefix="/api/orchestrator", tags=["orchestrator"])


@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "the-beacon"}
