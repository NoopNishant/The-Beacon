from typing import Literal, Optional
from pydantic import BaseModel, Field


class Region(BaseModel):
    type: Literal["text", "diagram", "formula"]
    bbox: list[int] = Field(..., min_length=4, max_length=4)
    confidence: float
    text: Optional[str] = None


class PageInfo(BaseModel):
    page_num: int
    image_url: str
    width: int
    height: int
    regions: list[Region]


class DiagramInfo(BaseModel):
    id: str
    url: str
    caption: str
    page_num: int


class CVIngestResponse(BaseModel):
    doc_id: str
    title: str
    raw_text: str
    original_file_url: Optional[str] = None
    file_ext: Optional[str] = None
    pages: list[PageInfo]
    diagrams: list[DiagramInfo]


class SummarizeRequest(BaseModel):
    raw_text: str
    diagrams: list[DiagramInfo] = []


class SummarySection(BaseModel):
    heading: str
    bullets: list[str]
    related_diagram_id: Optional[str] = None


class SummarizeResponse(BaseModel):
    tldr: str
    sections: list[SummarySection]
    key_takeaways: list[str]


class TopicsRequest(BaseModel):
    raw_text: str


class TopicItem(BaseModel):
    id: str
    name: str
    importance_score: int = Field(..., ge=1, le=10)
    pyq_match_level: Literal["high", "medium", "low"]
    summary: str


class TopicsResponse(BaseModel):
    topics: list[TopicItem]


class QuestionsRequest(BaseModel):
    raw_text: str
    topics: list[TopicItem] = []


class MCQItem(BaseModel):
    question: str
    options: list[str] = Field(..., min_length=4, max_length=4)
    correct_index: int = Field(..., ge=0, le=3)
    explanation: str
    topic_id: str


class ShortAnswerItem(BaseModel):
    question: str
    model_answer: str
    topic_id: str


class PossibleExamQuestion(BaseModel):
    question: str
    marks: Literal[5, 10]
    key_points_to_cover: list[str]
    topic_id: str


class QuestionsResponse(BaseModel):
    mcqs: list[MCQItem]
    short_answer: list[ShortAnswerItem]
    possible_exam_questions: list[PossibleExamQuestion]


class SearchDiscoverRequest(BaseModel):
    topics: list[str]
    mode: Literal["pyq", "notes"]


class SearchResultItem(BaseModel):
    title: str
    url: str
    snippet: str
    source_domain: str
    matched_topic: str
    type: Literal["web", "pdf"]


class SearchPreviewRequest(BaseModel):
    url: str


class SearchPreviewResponse(BaseModel):
    title: str
    author: Optional[str] = None
    site_name: Optional[str] = None
    markdown_content: str
    original_url: str
    fetch_status: Literal["ok", "blocked"]


class MindMapRequest(BaseModel):
    raw_text: str
    topics: list[TopicItem] = []
    diagrams: list[DiagramInfo] = []


class MindMapNodeData(BaseModel):
    id: str
    label: str
    category: Literal["root", "topic", "subtopic", "diagram", "question"]
    diagram_url: Optional[str] = None
    details: str


class MindMapEdgeData(BaseModel):
    id: str
    source: str
    target: str
    label: Optional[str] = None


class MindMapResponse(BaseModel):
    nodes: list[MindMapNodeData]
    edges: list[MindMapEdgeData]


class OrchestratorRequest(BaseModel):
    raw_text: str
    diagrams: list[DiagramInfo] = []
