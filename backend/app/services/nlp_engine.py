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

    async with httpx.AsyncClient(timeout=90.0, verify=settings.ssl_verify) as client:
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
            for fb in (
                "gemini-2.5-flash",
                "gemini-flash-lite-latest",
                "gemini-flash-latest",
                "gemini-3-flash-preview",
                "gemini-3.1-flash-lite-preview",
            ):
                if fb not in candidate_models:
                    candidate_models.append(fb)

            last_err = ""
            for gm in candidate_models:
                url = (
                    f"https://generativelanguage.googleapis.com/v1beta/models/"
                    f"{gm}:generateContent?key={api_key}"
                )
                for attempt in range(2):
                    try:
                        resp = await client.post(
                            url,
                            timeout=35.0,
                            json={
                                "system_instruction": {"parts": [{"text": system_prompt}]},
                                "contents": [{"parts": [{"text": user_prompt}]}],
                                "generationConfig": {
                                    "responseMimeType": "application/json",
                                    "temperature": 0.3,
                                    "maxOutputTokens": 8192,
                                },
                            },
                        )
                    except httpx.TimeoutException:
                        last_err = f"Timeout calling {gm}"
                        continue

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
                        await asyncio.sleep(0.8)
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


def _trim_source(raw_text: str, max_chars: int = 65000) -> str:
    if len(raw_text) <= max_chars:
        return raw_text
    head = raw_text[: int(max_chars * 0.7)]
    tail = raw_text[-int(max_chars * 0.3) :]
    return f"{head}\n\n[...middle section condensed due to length...]\n\n{tail}"


async def generate_summary(
    raw_text: str, diagrams: list[DiagramInfo]
) -> SummarizeResponse:
    diag_list = [
        {"id": d.id, "caption": d.caption, "page_num": d.page_num} for d in diagrams[:20]
    ]
    system_prompt = (
        "You are an expert university professor and exam coach. Produce a deeply elaborated, "
        "well-defined, exam-ready structured summary. Return ONLY valid JSON matching:\n"
        '{"tldr": "3-4 sentence comprehensive executive overview", '
        '"sections": [{"heading": "Clear Descriptive Heading", '
        '"bullets": ["Detailed, well-explained point with definitions, formulas, intuition, or edge cases"], '
        '"related_diagram_id": "string|null"}], '
        '"key_takeaways": ["High-yield exam takeaway or common pitfall"]}\n\n'
        "Requirements:\n"
        "- Create 5 to 8 well-organized sections covering all major concepts in the notes.\n"
        "- Include 4 to 7 rich, elaborated bullet points per section (never one-word or vague bullets; explain *why* and *how*).\n"
        "- Include 6 to 8 high-yield key_takeaways."
    )
    user_prompt = (
        f"Study Notes:\n{_trim_source(raw_text)}\n\n"
        f"Available Diagrams (link related_diagram_id to relevant sections when appropriate, else null):\n"
        f"{json.dumps(diag_list)}"
    )
    raw = await _call_llm_json(system_prompt, user_prompt)
    return SummarizeResponse.model_validate(raw)


async def extract_topics(raw_text: str) -> TopicsResponse:
    system_prompt = (
        "You are an exam-prep curriculum analyst. Return ONLY valid JSON matching:\n"
        '{"topics": [{"id": "slug-string", "name": "string", "importance_score": 1-10, '
        '"pyq_match_level": "high"|"medium"|"low", "summary": "2-sentence detailed scope"}]}\n'
        "Extract and rank 6 to 10 distinct, exam-relevant topics ordered from highest to lowest importance."
    )
    user_prompt = f"Extract and rank the most exam-relevant topics from these notes:\n\n{_trim_source(raw_text)}"
    raw = await _call_llm_json(system_prompt, user_prompt)
    return TopicsResponse.model_validate(raw)


async def generate_questions(
    raw_text: str, topics: list[TopicItem]
) -> QuestionsResponse:
    topic_refs = [{"id": t.id, "name": t.name} for t in topics]
    system_prompt = (
        "You are a senior university exam paper setter. Return ONLY valid JSON matching:\n"
        '{"mcqs": [{"question": "string", "options": ["A","B","C","D"], "correct_index": 0, '
        '"explanation": "Thorough step-by-step explanation", "topic_id": "string"}], '
        '"short_answer": [{"question": "string", "model_answer": "Detailed 3-5 sentence model answer", "topic_id": "string"}], '
        '"possible_exam_questions": [{"question": "string", "marks": 5 or 10, '
        '"key_points_to_cover": ["Detailed marking-scheme point"], "topic_id": "string"}]}'
    )
    user_prompt = (
        f"Notes:\n{_trim_source(raw_text)}\n\nTopics:\n{json.dumps(topic_refs)}\n\n"
        "Generate 6-8 conceptual and numerical MCQs (exactly 4 options each with thorough explanations), "
        "4-5 short answer questions with detailed model answers, and 4-5 possible long-form exam questions (5 or 10 marks) with 4-6 key_points_to_cover each."
    )
    raw = await _call_llm_json(system_prompt, user_prompt)
    return QuestionsResponse.model_validate(raw)


async def build_mindmap(
    raw_text: str, topics: list[TopicItem], diagrams: list[DiagramInfo]
) -> MindMapResponse:
    topic_refs = [{"id": t.id, "name": t.name} for t in topics]
    diag_refs = [{"id": d.id, "caption": d.caption, "url": d.url} for d in diagrams[:10]]
    system_prompt = (
        "You are a knowledge graph architect. Return ONLY valid JSON matching:\n"
        '{"nodes": [{"id": "string", "label": "string", "category": "root"|"topic"|"subtopic"|"diagram"|"question", '
        '"diagram_url": "string|null", "details": "string"}], '
        '"edges": [{"id": "string", "source": "string", "target": "string", "label": "string|null"}]}'
    )
    user_prompt = (
        f"Notes:\n{_trim_source(raw_text, 30000)}\n\nTopics:\n{json.dumps(topic_refs)}\n\n"
        f"Diagrams:\n{json.dumps(diag_refs)}\n\n"
        "Build a rich, connected concept mind map with 1 root node, 4-7 topic nodes, subtopics, any diagram nodes (preserving diagram_url), and 2-3 likely exam question nodes."
    )
    raw = await _call_llm_json(system_prompt, user_prompt)
    return MindMapResponse.model_validate(raw)
