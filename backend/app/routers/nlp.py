import httpx
from fastapi import APIRouter, HTTPException

from app.schemas import (
    MindMapRequest,
    MindMapResponse,
    QuestionsRequest,
    QuestionsResponse,
    SummarizeRequest,
    SummarizeResponse,
    TopicsRequest,
    TopicsResponse,
)
from app.services.nlp_engine import (
    build_mindmap,
    extract_topics,
    generate_questions,
    generate_summary,
)

router = APIRouter()


@router.post("/summarize", response_model=SummarizeResponse)
async def summarize(payload: SummarizeRequest):
    try:
        return await generate_summary(payload.raw_text, payload.diagrams)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=502, detail=f"LLM provider error: {exc.response.text}"
        ) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/topics", response_model=TopicsResponse)
async def topics(payload: TopicsRequest):
    try:
        return await extract_topics(payload.raw_text)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=502, detail=f"LLM provider error: {exc.response.text}"
        ) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/questions", response_model=QuestionsResponse)
async def questions(payload: QuestionsRequest):
    try:
        return await generate_questions(payload.raw_text, payload.topics)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=502, detail=f"LLM provider error: {exc.response.text}"
        ) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@router.post("/mindmap", response_model=MindMapResponse)
async def mindmap(payload: MindMapRequest):
    try:
        return await build_mindmap(payload.raw_text, payload.topics, payload.diagrams)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except httpx.HTTPStatusError as exc:
        raise HTTPException(
            status_code=502, detail=f"LLM provider error: {exc.response.text}"
        ) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
