from fastapi import APIRouter

from app.schemas import (
    SearchDiscoverRequest,
    SearchPreviewRequest,
    SearchPreviewResponse,
    SearchResultItem,
)
from app.services.web_scraper import discover_resources, fetch_readability_preview

router = APIRouter()


@router.post("/discover", response_model=list[SearchResultItem])
async def discover(payload: SearchDiscoverRequest):
    return await discover_resources(payload.topics, payload.mode)


@router.post("/preview", response_model=SearchPreviewResponse)
async def preview(payload: SearchPreviewRequest):
    return await fetch_readability_preview(payload.url)
