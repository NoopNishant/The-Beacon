from __future__ import annotations

import asyncio
import json
from typing import AsyncGenerator

from fastapi import APIRouter
from fastapi.responses import StreamingResponse

from app.schemas import OrchestratorRequest
from app.services.nlp_engine import (
    build_mindmap,
    extract_topics,
    generate_questions,
    generate_summary,
)
from app.services.web_scraper import discover_resources

router = APIRouter()


def _sse_event(payload: dict) -> str:
    return f"data: {json.dumps(payload)}\n\n"


async def _orchestrate_stream(req: OrchestratorRequest) -> AsyncGenerator[str, None]:
    # Stage 1: CV Parsing (already completed prior to orchestrator call)
    yield _sse_event({"stage": "cv", "status": "done"})

    # Stage 2: Summarizing
    yield _sse_event({"stage": "summarize", "status": "running"})
    try:
        summary = await generate_summary(req.raw_text, req.diagrams)
        yield _sse_event(
            {"stage": "summarize", "status": "done", "data": summary.model_dump()}
        )
    except Exception as exc:
        yield _sse_event({"stage": "summarize", "status": "error", "error": str(exc)})
        return

    # Stage 3: Extracting Topics
    yield _sse_event({"stage": "topics", "status": "running"})
    topics_list = []
    try:
        topics_res = await extract_topics(req.raw_text)
        topics_list = topics_res.topics
        yield _sse_event(
            {"stage": "topics", "status": "done", "data": topics_res.model_dump()}
        )
    except Exception as exc:
        yield _sse_event({"stage": "topics", "status": "error", "error": str(exc)})
        return

    # Stage 4: Generating Questions
    yield _sse_event({"stage": "questions", "status": "running"})
    try:
        questions = await generate_questions(req.raw_text, topics_list)
        yield _sse_event(
            {"stage": "questions", "status": "done", "data": questions.model_dump()}
        )
    except Exception as exc:
        yield _sse_event({"stage": "questions", "status": "error", "error": str(exc)})
        return

    # Stage 5: Searching PYQs & Notes
    yield _sse_event({"stage": "search", "status": "running"})
    try:
        topic_names = [t.name for t in topics_list] or ["Study Notes"]
        pyq_results, notes_results = await asyncio.gather(
            discover_resources(topic_names, "pyq"),
            discover_resources(topic_names, "notes"),
        )
        yield _sse_event(
            {
                "stage": "search",
                "status": "done",
                "data": {
                    "pyqResults": [r.model_dump() for r in pyq_results],
                    "notesResults": [r.model_dump() for r in notes_results],
                },
            }
        )
    except Exception as exc:
        yield _sse_event({"stage": "search", "status": "error", "error": str(exc)})
        return

    # Stage 6: Building Mind Map
    yield _sse_event({"stage": "mindmap", "status": "running"})
    try:
        mindmap = await build_mindmap(req.raw_text, topics_list, req.diagrams)
        yield _sse_event(
            {"stage": "mindmap", "status": "done", "data": mindmap.model_dump()}
        )
    except Exception as exc:
        yield _sse_event({"stage": "mindmap", "status": "error", "error": str(exc)})
        return

    yield _sse_event({"stage": "complete", "status": "done"})


@router.post("/run-all")
async def run_all(payload: OrchestratorRequest):
    return StreamingResponse(
        _orchestrate_stream(payload),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
