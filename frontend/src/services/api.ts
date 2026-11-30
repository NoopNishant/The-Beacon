import {
  AutoStage,
  CVIngestResponse,
  DiagramInfo,
  MindMapResponse,
  QuestionsResponse,
  SearchPreviewResponse,
  SearchResultItem,
  SummarizeResponse,
  TopicItem,
  TopicsResponse,
} from '../types/beacon';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export async function apiPost<TReq, TRes>(path: string, body: TReq): Promise<TRes> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let detail = `API error ${res.status}`;
    try {
      const errJson = (await res.json()) as { detail?: string };
      if (errJson.detail) detail = errJson.detail;
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }
  return res.json() as Promise<TRes>;
}

export async function summarizeApi(
  raw_text: string,
  diagrams: DiagramInfo[]
): Promise<SummarizeResponse> {
  return apiPost('/api/nlp/summarize', { raw_text, diagrams });
}

export async function extractTopicsApi(raw_text: string): Promise<TopicsResponse> {
  return apiPost('/api/nlp/topics', { raw_text });
}

export async function generateQuestionsApi(
  raw_text: string,
  topics: TopicItem[]
): Promise<QuestionsResponse> {
  return apiPost('/api/nlp/questions', { raw_text, topics });
}

export async function discoverSearchApi(
  topics: string[],
  mode: 'pyq' | 'notes'
): Promise<SearchResultItem[]> {
  return apiPost('/api/search/discover', { topics, mode });
}

export async function previewUrlApi(url: string): Promise<SearchPreviewResponse> {
  return apiPost('/api/search/preview', { url });
}

export async function buildMindMapApi(
  raw_text: string,
  topics: TopicItem[],
  diagrams: DiagramInfo[]
): Promise<MindMapResponse> {
  return apiPost('/api/nlp/mindmap', { raw_text, topics, diagrams });
}

export interface OrchestratorEvent {
  stage: AutoStage | 'complete';
  status: 'running' | 'done' | 'error';
  data?: unknown;
  error?: string;
}

export async function runAllOrchestratorStream(
  raw_text: string,
  diagrams: DiagramInfo[],
  onEvent: (event: OrchestratorEvent) => void
): Promise<void> {
  const res = await fetch(`${API_BASE}/api/orchestrator/run-all`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw_text, diagrams }),
  });

  if (!res.ok || !res.body) {
    throw new Error(`Orchestrator error ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split('\n\n');
    buffer = parts.pop() || '';

    for (const part of parts) {
      const line = part
        .split('\n')
        .find((l) => l.startsWith('data: '));
      if (!line) continue;
      try {
        const parsed = JSON.parse(line.slice(6)) as OrchestratorEvent;
        onEvent(parsed);
      } catch {
        // ignore malformed chunk
      }
    }
  }
}

export async function ingestNoteApi(payload: {
  file?: File;
  rawText?: string;
  title?: string;
}): Promise<CVIngestResponse> {
  const form = new FormData();
  if (payload.file) {
    form.append('file', payload.file);
  }
  if (payload.rawText) {
    form.append('raw_text', payload.rawText);
  }
  if (payload.title) {
    form.append('title', payload.title);
  }

  const res = await fetch(`${API_BASE}/api/cv/ingest`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    let detail = `Server returned ${res.status}`;
    try {
      const errJson = (await res.json()) as { detail?: string };
      if (errJson.detail) detail = errJson.detail;
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }
  return res.json() as Promise<CVIngestResponse>;
}

export { API_BASE };
