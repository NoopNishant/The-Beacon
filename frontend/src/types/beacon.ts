export type ModuleId =
  | 'ingest'
  | 'summary'
  | 'topics'
  | 'quiz'
  | 'web'
  | 'mindmap';

export type ViewMode = 'focused' | 'split';

export type HighlightColor = 'gold' | 'clay' | 'sage';

export interface Region {
  type: 'text' | 'diagram' | 'formula';
  bbox: [number, number, number, number]; // [x, y, w, h] in image pixel coordinates
  confidence: number;
  text?: string;
}

export interface PageInfo {
  page_num: number;
  image_url: string;
  width: number;
  height: number;
  regions: Region[];
}

export interface DiagramInfo {
  id: string;
  url: string;
  caption: string;
  page_num: number;
}

export interface CVIngestResponse {
  doc_id: string;
  title: string;
  raw_text: string;
  original_file_url?: string | null;
  file_ext?: string | null;
  pages: PageInfo[];
  diagrams: DiagramInfo[];
}

export interface SummarySection {
  heading: string;
  bullets: string[];
  related_diagram_id: string | null;
}

export interface SummarizeResponse {
  tldr: string;
  sections: SummarySection[];
  key_takeaways: string[];
}

export interface TopicItem {
  id: string;
  name: string;
  importance_score: number;
  pyq_match_level: 'high' | 'medium' | 'low';
  summary: string;
}

export interface TopicsResponse {
  topics: TopicItem[];
}

export interface MCQItem {
  question: string;
  options: [string, string, string, string];
  correct_index: number;
  explanation: string;
  topic_id: string;
}

export interface ShortAnswerItem {
  question: string;
  model_answer: string;
  topic_id: string;
}

export interface PossibleExamQuestion {
  question: string;
  marks: 5 | 10;
  key_points_to_cover: string[];
  topic_id: string;
}

export interface QuestionsResponse {
  mcqs: MCQItem[];
  short_answer: ShortAnswerItem[];
  possible_exam_questions: PossibleExamQuestion[];
}

export interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  source_domain: string;
  matched_topic: string;
  type: 'web' | 'pdf';
}

export interface SearchPreviewResponse {
  title: string;
  author?: string | null;
  site_name?: string | null;
  markdown_content: string;
  original_url: string;
  fetch_status: 'ok' | 'blocked';
}

export interface MindMapNodeData {
  id: string;
  label: string;
  category: 'root' | 'topic' | 'subtopic' | 'diagram' | 'question';
  diagram_url?: string;
  details: string;
}

export interface MindMapEdgeData {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface MindMapResponse {
  nodes: MindMapNodeData[];
  edges: MindMapEdgeData[];
}

export interface Highlight {
  id: string;
  doc_id: string;
  source_module: 'ingest' | 'summary' | 'preview';
  anchor_id: string;
  text: string;
  color: HighlightColor;
  note?: string;
  created_at: string;
}

export type AutoStage =
  | 'cv'
  | 'summarize'
  | 'topics'
  | 'questions'
  | 'search'
  | 'mindmap';

export interface StudyUnit {
  id: string;
  name: string;
  created_at: string;
}

export interface WorkspaceDocument {
  id: string;
  title: string;
  subject: string;
  unit_id?: string;
  uploaded_at: string;
  cv: CVIngestResponse;
  summary: SummarizeResponse | null;
  topics: TopicItem[];
  questions: QuestionsResponse | null;
  pyqResults: SearchResultItem[];
  notesResults: SearchResultItem[];
  mindMap: MindMapResponse | null;
}

export interface ExportedUnitBundle {
  kind: 'beacon-unit' | 'beacon-note';
  exported_at: string;
  unit?: StudyUnit;
  documents: WorkspaceDocument[];
  highlights: Highlight[];
  quizAnswers: Record<string, Record<number, number>>;
}
