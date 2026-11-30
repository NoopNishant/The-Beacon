from __future__ import annotations

import asyncio
import json
import re
from typing import Any

import httpx

from app.config import settings
from app.schemas import (
    DiagramInfo,
    MindMapResponse,
    QuestionsResponse,
    SummarizeResponse,
    TopicItem,
    TopicsResponse,
)


def _extract_json_block(text: str) -> Any:
    text = text.strip()
    fence = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    if fence:
        text = fence.group(1).strip()
    # Remove trailing commas before closing brackets/braces
    text = re.sub(r",\s*([}\]])", r"\1", text)
    return json.loads(text)


async def _call_llm_json(system_prompt: str, user_prompt: str) -> Any:
    provider = settings.llm_provider.lower().strip()
    api_key = settings.llm_api_key.strip()
    model = settings.llm_model.strip()

    if provider in {"openai", "gemini"} and (
        not api_key or api_key == "your_llm_api_key_here"
    ):
        raise ValueError(
            f"LLM_API_KEY is missing or still set to placeholder for provider '{provider}'. "
            "Please configure .env with your API key."
        )

    async with httpx.AsyncClient(timeout=60.0) as client:
        if provider == "openai":
            resp = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": model or "gpt-4o-mini",
                    "response_format": {"type": "json_object"},
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                    "temperature": 0.3,
                },
            )
            resp.raise_for_status()
            content = resp.json()["choices"][0]["message"]["content"]
            return _extract_json_block(content)

        if provider == "gemini":
            primary_model = model or "gemini-2.5-flash-lite"
            candidate_models = [primary_model]
            for fb in ("gemini-2.5-flash", "gemini-flash-lite-latest"):
                if fb not in candidate_models:
                    candidate_models.append(fb)

            last_err = ""
            for gm in candidate_models:
                url = (
                    f"https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{gm}:generateContent?key={api_key}"
                )
                for attempt in range(2):
                    resp = await client.post(
                        url,
                        timeout=25.0,
                        json={
                            "system_instruction": {"parts": [{"text": system_prompt}]},
                            "contents": [{"parts": [{"text": user_prompt}]}],
                            "generationConfig": {
                                "responseMimeType": "application/json",
                                "temperature": 0.3,
                            },
                        },
                    )
                    if not resp.is_error:
                        data = resp.json()
                        content = data["candidates"][0]["content"]["parts"][0]["text"]
                        try:
                            return _extract_json_block(content)
                        except json.JSONDecodeError as je:
                            last_err = f"Invalid JSON from {gm}: {je}"
                            continue
                    last_err = f"Gemini API error ({resp.status_code}): {resp.text}"
                    if resp.status_code in {429, 503}:
                        await asyncio.sleep(1.0)
                        continue
                    break
            raise ValueError(last_err)

        if provider == "ollama":
            base = settings.ollama_base_url.rstrip("/")
            resp = await client.post(
                f"{base}/api/chat",
                json={
                    "model": model or "llama3.1",
                    "format": "json",
                    "stream": False,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_prompt},
                    ],
                },
            )
            resp.raise_for_status()
            content = resp.json()["message"]["content"]
            return _extract_json_block(content)

    raise ValueError(f"Unsupported LLM_PROVIDER: {settings.llm_provider}")


async def generate_summary(
    raw_text: str, diagrams: list[DiagramInfo]
) -> SummarizeResponse:
    diag_list = [
        {"id": d.id, "caption": d.caption, "page_num": d.page_num} for d in diagrams
    ]
    system_prompt = (
        "You are an expert academic study assistant. Return ONLY valid JSON matching:\n"
        '{"tldr": "string", "sections": [{"heading": "string", "bullets": ["string"], '
        '"related_diagram_id": "string|null"}], "key_takeaways": ["string"]}'
    )
    user_prompt = (
        f"Study Notes:\n{raw_text}\n\n"
        f"Available Diagrams (link related_diagram_id to relevant sections when appropriate, else null):\n"
        f"{json.dumps(diag_list)}"
    )
    raw = await _call_llm_json(system_prompt, user_prompt)
    return SummarizeResponse.model_validate(raw)


async def extract_topics(raw_text: str) -> TopicsResponse:
    system_prompt = (
        "You are an exam-prep curriculum analyst. Return ONLY valid JSON matching:\n"
        '{"topics": [{"id": "slug-string", "name": "string", "importance_score": 1-10, '
        '"pyq_match_level": "high"|"medium"|"low", "summary": "string"}]}'
    )
    user_prompt = f"Extract and rank the 4-7 most exam-relevant topics from these notes:\n\n{raw_text}"
    raw = await _call_llm_json(system_prompt, user_prompt)
    return TopicsResponse.model_validate(raw)


async def generate_questions(
    raw_text: str, topics: list[TopicItem]
) -> QuestionsResponse:
    topic_refs = [{"id": t.id, "name": t.name} for t in topics]
    system_prompt = (
        "You are an exam paper setter. Return ONLY valid JSON matching:\n"
        '{"mcqs": [{"question": "string", "options": ["A","B","C","D"], "correct_index": 0, '
        '"explanation": "string", "topic_id": "string"}], '
        '"short_answer": [{"question": "string", "model_answer": "string", "topic_id": "string"}], '
        '"possible_exam_questions": [{"question": "string", "marks": 5 or 10, '
        '"key_points_to_cover": ["string"], "topic_id": "string"}]}'
    )
    user_prompt = (
        f"Notes:\n{raw_text}\n\nTopics:\n{json.dumps(topic_refs)}\n\n"
        "Generate 3-5 MCQs (exactly 4 options each), 2-3 short answer questions, and 2-3 possible exam questions (5 or 10 marks)."
    )
    raw = await _call_llm_json(system_prompt, user_prompt)
    return QuestionsResponse.model_validate(raw)


async def build_mindmap(
    raw_text: str, topics: list[TopicItem], diagrams: list[DiagramInfo]
) -> MindMapResponse:
    topic_refs = [{"id": t.id, "name": t.name} for t in topics]
    diag_refs = [{"id": d.id, "caption": d.caption, "url": d.url} for d in diagrams]
    system_prompt = (
        "You are a knowledge graph architect. Return ONLY valid JSON matching:\n"
        '{"nodes": [{"id": "string", "label": "string", "category": "root"|"topic"|"subtopic"|"diagram"|"question", '
        '"diagram_url": "string|null", "details": "string"}], '
        '"edges": [{"id": "string", "source": "string", "target": "string", "label": "string|null"}]}'
    )
    user_prompt = (
        f"Notes:\n{raw_text}\n\nTopics:\n{json.dumps(topic_refs)}\n\n"
        f"Diagrams:\n{json.dumps(diag_refs)}\n\n"
        "Build a connected concept mind map with 1 root node, topic nodes, subtopics, any diagram nodes (preserving diagram_url), and 1-2 likely exam question nodes."
    )
    raw = await _call_llm_json(system_prompt, user_prompt)
    return MindMapResponse.model_validate(raw)
