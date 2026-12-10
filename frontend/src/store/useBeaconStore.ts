import { create } from 'zustand';
import {
  AutoStage,
  ExportedUnitBundle,
  Highlight,
  HighlightColor,
  ModuleId,
  SearchPreviewResponse,
  StudyUnit,
  ViewMode,
  WorkspaceDocument,
} from '../types/beacon';
import {
  MOCK_DOCUMENTS,
  MOCK_INITIAL_HIGHLIGHTS,
  MOCK_PREVIEWS,
} from '../data/mockWorkspace';
import {
  buildMindMapApi,
  discoverSearchApi,
  extractTopicsApi,
  generateQuestionsApi,
  ingestNoteApi,
  previewUrlApi,
  runAllOrchestratorStream,
  summarizeApi,
} from '../services/api';
import {
  MindMapResponse,
  QuestionsResponse,
  SearchResultItem,
  SummarizeResponse,
  TopicsResponse,
} from '../types/beacon';

const HIGHLIGHTS_STORAGE_KEY = 'beacon-highlights-v1';
const DOCUMENTS_STORAGE_KEY = 'beacon-documents-v1';
const QUIZ_STORAGE_KEY = 'beacon-quiz-v1';
const UNITS_STORAGE_KEY = 'beacon-units-v1';
const SESSION_STORAGE_KEY = 'beacon-session-v1';
const SEEDED_STORAGE_KEY = 'beacon-seeded-v1';
const THEME_STORAGE_KEY = 'beacon-theme-v1';
const CITY_STORAGE_KEY = 'beacon-city-v1';

export interface CityState {
  extraFloors: number;
  extraBuildings: number;
  masteredTopicIds: string[];
}

function loadCityState(): CityState {
  try {
    const raw = localStorage.getItem(CITY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CityState>;
      return {
        extraFloors: Number(parsed.extraFloors) || 0,
        extraBuildings: Number(parsed.extraBuildings) || 0,
        masteredTopicIds: Array.isArray(parsed.masteredTopicIds)
          ? parsed.masteredTopicIds
          : [],
      };
    }
  } catch {
    // ignore
  }
  return { extraFloors: 0, extraBuildings: 0, masteredTopicIds: [] };
}

function saveCityState(city: CityState) {
  try {
    localStorage.setItem(CITY_STORAGE_KEY, JSON.stringify(city));
  } catch {
    // ignore
  }
}

function loadTheme(): 'day' | 'night' {
  try {
    const t = localStorage.getItem(THEME_STORAGE_KEY);
    if (t === 'night' || t === 'day') {
      document.documentElement.setAttribute('data-theme', t);
      return t;
    }
  } catch {
    // ignore
  }
  return 'day';
}

interface SavedSession {
  activeDocId: string;
  activeModule: ModuleId;
  secondaryModule: ModuleId;
  viewMode: ViewMode;
  selectedTopicId: string | null;
}

function loadHighlights(): Highlight[] {
  try {
    const raw = localStorage.getItem(HIGHLIGHTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Highlight[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function saveHighlights(highlights: Highlight[]) {
  try {
    localStorage.setItem(HIGHLIGHTS_STORAGE_KEY, JSON.stringify(highlights));
  } catch {
    // ignore storage errors
  }
}

function loadDocuments(): WorkspaceDocument[] {
  try {
    const raw = localStorage.getItem(DOCUMENTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkspaceDocument[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function saveDocuments(documents: WorkspaceDocument[]) {
  try {
    localStorage.setItem(DOCUMENTS_STORAGE_KEY, JSON.stringify(documents));
  } catch {
    // ignore storage errors
  }
}

function loadQuizAnswers(): Record<string, Record<number, number>> {
  try {
    const raw = localStorage.getItem(QUIZ_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as Record<string, Record<number, number>>;
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

function saveQuizAnswers(quizAnswers: Record<string, Record<number, number>>) {
  try {
    localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(quizAnswers));
  } catch {
    // ignore storage errors
  }
}

function loadUnits(): StudyUnit[] {
  try {
    const raw = localStorage.getItem(UNITS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StudyUnit[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

function saveUnits(units: StudyUnit[]) {
  try {
    localStorage.setItem(UNITS_STORAGE_KEY, JSON.stringify(units));
  } catch {
    // ignore
  }
}

function loadSession(): Partial<SavedSession> {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Partial<SavedSession>;
  } catch {
    // ignore
  }
  return {};
}

function saveSession(session: SavedSession) {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // ignore
  }
}

interface BeaconState {
  documents: WorkspaceDocument[];
  units: StudyUnit[];
  activeDocId: string;
  activeModule: ModuleId;
  secondaryModule: ModuleId;
  viewMode: ViewMode;
  sidebarOpen: boolean;
  cvInspectorOpen: boolean;
  theme: 'day' | 'night';
  toggleTheme: () => void;
  cityState: CityState;
  addCityFloor: () => void;
  addCityBuilding: () => void;
  toggleTopicMastered: (topicId: string) => void;
  selectedTopicId: string | null;
  highlights: Highlight[];
  previewOpen: boolean;
  previewLoading: boolean;
  previewData: SearchPreviewResponse | null;
  zoomedDiagramId: string | null;

  // Manual & Auto mode states
  loadingModule: ModuleId | null;
  ingestError: string | null;
  moduleErrors: Partial<Record<ModuleId, string>>;
  autoModeRunning: boolean;
  autoError: string | null;
  activeAutoStage: AutoStage | null;
  autoStagesCompleted: AutoStage[];

  // Scroll target for Highlights Vault navigation
  scrollTarget: { module: ModuleId; anchorId: string; nonce: number } | null;

  // Interactive Quiz tracking: docId -> { questionIdx: chosenOptionIdx }
  quizAnswers: Record<string, Record<number, number>>;

  // Actions
  setActiveDoc: (docId: string) => void;
  deleteDoc: (docId: string) => void;
  createUnit: (name: string) => StudyUnit;
  deleteUnit: (unitId: string) => void;
  assignDocToUnit: (docId: string, unitId?: string) => void;
  importBundleFromJson: (rawJson: string) => { ok: boolean; message: string };
  startFreshNote: () => void;
  loadSampleWorkspace: () => void;
  saveAllToStorage: () => void;
  lastSavedAt: string | null;
  setActiveModule: (module: ModuleId) => void;
  setSecondaryModule: (module: ModuleId) => void;
  setViewMode: (mode: ViewMode) => void;
  toggleSidebar: () => void;
  toggleCvInspector: () => void;
  setSelectedTopicId: (topicId: string | null) => void;
  addHighlight: (payload: {
    source_module: 'ingest' | 'summary' | 'preview';
    anchor_id: string;
    text: string;
    color: HighlightColor;
    note?: string;
  }) => void;
  removeHighlight: (id: string) => void;
  updateHighlightNote: (id: string, note: string) => void;
  openPreviewForUrl: (url: string, fallbackTitle?: string) => void;
  closePreview: () => void;
  setZoomedDiagramId: (id: string | null) => void;
  selectQuizAnswer: (docId: string, qIndex: number, optionIndex: number) => void;
  resetQuiz: (docId: string) => void;
  jumpToHighlight: (hl: Highlight) => void;
  runManualModule: (module: ModuleId) => Promise<void>;
  clearModuleError: (module: ModuleId) => void;
  runAutoIlluminate: () => Promise<void>;
  clearAutoError: () => void;
  runMockManualModule: (module: ModuleId) => void;
  runMockAutoIlluminate: () => void;
  simulateMockUpload: (title: string, rawText: string) => void;
  ingestNoteFromUpload: (payload: {
    file?: File;
    rawText?: string;
    title?: string;
    unitId?: string;
  }) => Promise<boolean>;
  clearIngestError: () => void;
}

const AUTO_SEQUENCE: AutoStage[] = [
  'cv',
  'summarize',
  'topics',
  'questions',
  'search',
  'mindmap',
];

export const useBeaconStore = create<BeaconState>((set, get) => {
  let initialDocs = loadDocuments();
  let initialUnits = loadUnits();
  let initialHighlights = loadHighlights();

  const isSeeded = (() => {
    try {
      return localStorage.getItem(SEEDED_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  })();

  if (!isSeeded && initialDocs.length === 0) {
    const demoUnit: StudyUnit = {
      id: 'unit-demo-starter',
      name: 'Demo Study Pack',
      created_at: new Date().toLocaleDateString(),
    };
    initialUnits = [demoUnit];
    initialDocs = MOCK_DOCUMENTS.map((d) => ({ ...d, unit_id: demoUnit.id }));
    initialHighlights = MOCK_INITIAL_HIGHLIGHTS;
    saveUnits(initialUnits);
    saveDocuments(initialDocs);
    saveHighlights(initialHighlights);
    try {
      localStorage.setItem(SEEDED_STORAGE_KEY, '1');
    } catch {
      // ignore
    }
  }

  const savedSess = loadSession();
  const restoredDocId =
    savedSess.activeDocId && initialDocs.some((d) => d.id === savedSess.activeDocId)
      ? savedSess.activeDocId
      : initialDocs[0]?.id || '';
  const persistCurrentSession = (patch: Partial<SavedSession> = {}) => {
    const s = get();
    saveSession({
      activeDocId: patch.activeDocId ?? s.activeDocId,
      activeModule: patch.activeModule ?? s.activeModule,
      secondaryModule: patch.secondaryModule ?? s.secondaryModule,
      viewMode: patch.viewMode ?? s.viewMode,
      selectedTopicId:
        'selectedTopicId' in patch ? patch.selectedTopicId ?? null : s.selectedTopicId,
    });
  };

  return {
    documents: initialDocs,
    units: initialUnits,
    activeDocId: restoredDocId,
    activeModule: savedSess.activeModule || 'ingest',
    secondaryModule: savedSess.secondaryModule || 'summary',
    viewMode:
      savedSess.viewMode || (initialDocs.length > 0 ? 'split' : 'focused'),
    sidebarOpen: true,
    cvInspectorOpen: true,
    theme: loadTheme(),
    cityState: loadCityState(),
    selectedTopicId: savedSess.selectedTopicId ?? null,
    highlights: initialHighlights,
    previewOpen: false,
    previewLoading: false,
    previewData: null,
    zoomedDiagramId: null,
    loadingModule: null,
    ingestError: null,
    moduleErrors: {},
    autoModeRunning: false,
    autoError: null,
    activeAutoStage: null,
    autoStagesCompleted: [],
    scrollTarget: null,
    quizAnswers: loadQuizAnswers(),
    lastSavedAt: null,

  setActiveDoc: (docId) => {
    set({ activeDocId: docId, selectedTopicId: null, zoomedDiagramId: null });
    persistCurrentSession({ activeDocId: docId, selectedTopicId: null });
  },

  deleteDoc: (docId) => {
    const updated = get().documents.filter((d) => d.id !== docId);
    const updatedHl = get().highlights.filter((h) => h.doc_id !== docId);
    const nextDocId =
      get().activeDocId === docId ? updated[0]?.id || '' : get().activeDocId;
    saveDocuments(updated);
    saveHighlights(updatedHl);
    set({
      documents: updated,
      highlights: updatedHl,
      activeDocId: nextDocId,
      selectedTopicId: null,
    });
    persistCurrentSession({ activeDocId: nextDocId, selectedTopicId: null });
  },

  createUnit: (name) => {
    const unit: StudyUnit = {
      id: `unit-${Date.now()}`,
      name: name.trim() || 'Untitled Unit',
      created_at: new Date().toLocaleDateString(),
    };
    const updated = [unit, ...get().units];
    saveUnits(updated);
    set({ units: updated });
    return unit;
  },

  deleteUnit: (unitId) => {
    const updatedUnits = get().units.filter((u) => u.id !== unitId);
    const updatedDocs = get().documents.map((d) =>
      d.unit_id === unitId ? { ...d, unit_id: undefined } : d
    );
    saveUnits(updatedUnits);
    saveDocuments(updatedDocs);
    set({ units: updatedUnits, documents: updatedDocs });
  },

  assignDocToUnit: (docId, unitId) => {
    const updatedDocs = get().documents.map((d) =>
      d.id === docId ? { ...d, unit_id: unitId || undefined } : d
    );
    saveDocuments(updatedDocs);
    set({ documents: updatedDocs });
  },

  importBundleFromJson: (rawJson) => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<ExportedUnitBundle> & {
        document?: WorkspaceDocument;
      };

      let incomingDocs: WorkspaceDocument[] = [];
      let incomingHighlights: Highlight[] = [];
      let incomingQuiz: Record<string, Record<number, number>> = {};
      let incomingUnit: StudyUnit | undefined;

      if (Array.isArray(parsed.documents)) {
        incomingDocs = parsed.documents;
        incomingHighlights = Array.isArray(parsed.highlights) ? parsed.highlights : [];
        incomingQuiz = parsed.quizAnswers || {};
        incomingUnit = parsed.unit;
      } else if (parsed.document) {
        incomingDocs = [parsed.document];
        incomingHighlights = Array.isArray(parsed.highlights) ? parsed.highlights : [];
        if (parsed.quizAnswers) {
          incomingQuiz = {
            [parsed.document.id]: parsed.quizAnswers as unknown as Record<number, number>,
          };
        }
      } else {
        return { ok: false, message: 'Unrecognized .beacon.json format.' };
      }

      if (incomingDocs.length === 0) {
        return { ok: false, message: 'No documents found in the uploaded file.' };
      }

      let updatedUnits = [...get().units];
      if (incomingUnit && !updatedUnits.some((u) => u.id === incomingUnit!.id)) {
        updatedUnits = [incomingUnit, ...updatedUnits];
      }

      const existingDocIds = new Set(get().documents.map((d) => d.id));
      const mergedDocs = [
        ...incomingDocs.filter((d) => !existingDocIds.has(d.id)),
        ...get().documents.map((existing) => {
          const replacement = incomingDocs.find((d) => d.id === existing.id);
          return replacement || existing;
        }),
      ];

      const existingHlIds = new Set(get().highlights.map((h) => h.id));
      const mergedHighlights = [
        ...incomingHighlights.filter((h) => !existingHlIds.has(h.id)),
        ...get().highlights,
      ];

      const mergedQuiz = { ...get().quizAnswers, ...incomingQuiz };

      saveUnits(updatedUnits);
      saveDocuments(mergedDocs);
      saveHighlights(mergedHighlights);
      saveQuizAnswers(mergedQuiz);

      const firstId = incomingDocs[0].id;
      set({
        units: updatedUnits,
        documents: mergedDocs,
        highlights: mergedHighlights,
        quizAnswers: mergedQuiz,
        activeDocId: firstId,
        viewMode: 'split',
      });
      persistCurrentSession({ activeDocId: firstId, viewMode: 'split' });

      return {
        ok: true,
        message: `Imported ${incomingDocs.length} note(s)${
          incomingUnit ? ` into unit "${incomingUnit.name}"` : ''
        }.`,
      };
    } catch {
      return { ok: false, message: 'Invalid JSON file.' };
    }
  },

  startFreshNote: () => {
    set({
      activeDocId: '',
      activeModule: 'ingest',
      viewMode: 'focused',
      selectedTopicId: null,
      ingestError: null,
    });
    persistCurrentSession({
      activeDocId: '',
      activeModule: 'ingest',
      viewMode: 'focused',
      selectedTopicId: null,
    });
  },

  loadSampleWorkspace: () => {
    const existingIds = new Set(get().documents.map((d) => d.id));
    const merged = [
      ...get().documents,
      ...MOCK_DOCUMENTS.filter((d) => !existingIds.has(d.id)),
    ];
    const existingHlIds = new Set(get().highlights.map((h) => h.id));
    const mergedHl = [
      ...get().highlights,
      ...MOCK_INITIAL_HIGHLIGHTS.filter((h) => !existingHlIds.has(h.id)),
    ];
    saveDocuments(merged);
    saveHighlights(mergedHl);
    set({
      documents: merged,
      highlights: mergedHl,
      activeDocId: MOCK_DOCUMENTS[0].id,
      viewMode: 'split',
    });
    persistCurrentSession({ activeDocId: MOCK_DOCUMENTS[0].id, viewMode: 'split' });
  },

  saveAllToStorage: () => {
    saveUnits(get().units);
    saveDocuments(get().documents);
    saveHighlights(get().highlights);
    saveQuizAnswers(get().quizAnswers);
    persistCurrentSession();
    set({
      lastSavedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    });
  },

  setActiveModule: (module) => {
    set({ activeModule: module });
    persistCurrentSession({ activeModule: module });
  },

  setSecondaryModule: (module) => {
    set({ secondaryModule: module });
    persistCurrentSession({ secondaryModule: module });
  },

  setViewMode: (mode) => {
    set({ viewMode: mode });
    persistCurrentSession({ viewMode: mode });
  },

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

  toggleTheme: () =>
    set((s) => {
      const next = s.theme === 'day' ? 'night' : 'day';
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
        document.documentElement.setAttribute('data-theme', next);
      } catch {
        // ignore
      }
      return { theme: next };
    }),

  addCityFloor: () =>
    set((s) => {
      const next = { ...s.cityState, extraFloors: s.cityState.extraFloors + 1 };
      saveCityState(next);
      return { cityState: next };
    }),

  addCityBuilding: () =>
    set((s) => {
      const next = {
        ...s.cityState,
        extraBuildings: s.cityState.extraBuildings + 1,
      };
      saveCityState(next);
      return { cityState: next };
    }),

  toggleTopicMastered: (topicId) =>
    set((s) => {
      const exists = s.cityState.masteredTopicIds.includes(topicId);
      const masteredTopicIds = exists
        ? s.cityState.masteredTopicIds.filter((id) => id !== topicId)
        : [...s.cityState.masteredTopicIds, topicId];
      const next = { ...s.cityState, masteredTopicIds };
      saveCityState(next);
      return { cityState: next };
    }),

  toggleCvInspector: () => set((s) => ({ cvInspectorOpen: !s.cvInspectorOpen })),

  setSelectedTopicId: (topicId) =>
    set((s) => ({
      selectedTopicId: s.selectedTopicId === topicId ? null : topicId,
    })),

  addHighlight: ({ source_module, anchor_id, text, color, note }) => {
    const newHighlight: Highlight = {
      id: `hl-${Date.now()}`,
      doc_id: get().activeDocId,
      source_module,
      anchor_id,
      text: text.trim(),
      color,
      note: note?.trim() || undefined,
      created_at: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    const updated = [newHighlight, ...get().highlights];
    saveHighlights(updated);
    set({ highlights: updated });
  },

  removeHighlight: (id) => {
    const updated = get().highlights.filter((h) => h.id !== id);
    saveHighlights(updated);
    set({ highlights: updated });
  },

  updateHighlightNote: (id, note) => {
    const updated = get().highlights.map((h) =>
      h.id === id ? { ...h, note: note.trim() || undefined } : h
    );
    saveHighlights(updated);
    set({ highlights: updated });
  },

  openPreviewForUrl: async (url, fallbackTitle) => {
    const mock = MOCK_PREVIEWS[url];
    if (mock) {
      set({ previewOpen: true, previewLoading: false, previewData: mock });
      return;
    }

    set({
      previewOpen: true,
      previewLoading: true,
      previewData: {
        title: fallbackTitle || 'Loading editorial preview…',
        author: null,
        site_name: null,
        markdown_content: '',
        original_url: url,
        fetch_status: 'ok',
      },
    });

    try {
      const data = await previewUrlApi(url);
      set({ previewLoading: false, previewData: data });
    } catch {
      const domain = (() => {
        try {
          return new URL(url).hostname;
        } catch {
          return 'source.edu';
        }
      })();
      set({
        previewLoading: false,
        previewData: {
          title: fallbackTitle || `Source (${domain})`,
          author: null,
          site_name: domain,
          markdown_content: '',
          original_url: url,
          fetch_status: 'blocked',
        },
      });
    }
  },

  closePreview: () => set({ previewOpen: false }),

  setZoomedDiagramId: (id) => set({ zoomedDiagramId: id }),

  selectQuizAnswer: (docId, qIndex, optionIndex) =>
    set((s) => {
      const updated = {
        ...s.quizAnswers,
        [docId]: {
          ...(s.quizAnswers[docId] || {}),
          [qIndex]: optionIndex,
        },
      };
      saveQuizAnswers(updated);
      return { quizAnswers: updated };
    }),

  resetQuiz: (docId) =>
    set((s) => {
      const updated = {
        ...s.quizAnswers,
        [docId]: {},
      };
      saveQuizAnswers(updated);
      return { quizAnswers: updated };
    }),

  jumpToHighlight: (hl) => {
    if (hl.doc_id !== get().activeDocId) {
      set({ activeDocId: hl.doc_id });
    }
    if (hl.source_module === 'preview') {
      set({ previewOpen: true });
      return;
    }
    const targetMod: ModuleId = hl.source_module === 'ingest' ? 'ingest' : 'summary';
    set({
      activeModule: targetMod,
      scrollTarget: {
        module: targetMod,
        anchorId: hl.anchor_id,
        nonce: Date.now(),
      },
    });
  },

  clearModuleError: (module) =>
    set((s) => {
      const next = { ...s.moduleErrors };
      delete next[module];
      return { moduleErrors: next };
    }),

  runManualModule: async (module) => {
    const doc = get().documents.find((d) => d.id === get().activeDocId);
    if (!doc) return;

    set((s) => {
      const nextErrors = { ...s.moduleErrors };
      delete nextErrors[module];
      return { loadingModule: module, activeModule: module, moduleErrors: nextErrors };
    });

    try {
      if (module === 'summary') {
        const summary = await summarizeApi(doc.cv.raw_text, doc.cv.diagrams);
        set((s) => {
          const documents = s.documents.map((d) =>
            d.id === doc.id ? { ...d, summary } : d
          );
          saveDocuments(documents);
          return { documents, loadingModule: null };
        });
        return;
      }
      if (module === 'topics') {
        const res = await extractTopicsApi(doc.cv.raw_text);
        set((s) => {
          const documents = s.documents.map((d) =>
            d.id === doc.id ? { ...d, topics: res.topics } : d
          );
          saveDocuments(documents);
          return { documents, loadingModule: null };
        });
        return;
      }
      if (module === 'quiz') {
        const questions = await generateQuestionsApi(doc.cv.raw_text, doc.topics);
        set((s) => {
          const documents = s.documents.map((d) =>
            d.id === doc.id ? { ...d, questions } : d
          );
          saveDocuments(documents);
          return { documents, loadingModule: null };
        });
        return;
      }
      if (module === 'web') {
        const topicNames =
          doc.topics.length > 0
            ? doc.topics.map((t) => t.name)
            : [doc.title];
        const [pyqResults, notesResults] = await Promise.all([
          discoverSearchApi(topicNames, 'pyq'),
          discoverSearchApi(topicNames, 'notes'),
        ]);
        set((s) => {
          const documents = s.documents.map((d) =>
            d.id === doc.id ? { ...d, pyqResults, notesResults } : d
          );
          saveDocuments(documents);
          return { documents, loadingModule: null };
        });
        return;
      }
      if (module === 'mindmap') {
        const mindMap = await buildMindMapApi(
          doc.cv.raw_text,
          doc.topics,
          doc.cv.diagrams
        );
        set((s) => {
          const documents = s.documents.map((d) =>
            d.id === doc.id ? { ...d, mindMap } : d
          );
          saveDocuments(documents);
          return { documents, loadingModule: null };
        });
        return;
      }

      get().runMockManualModule(module);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to run module.';
      set((s) => ({
        loadingModule: null,
        moduleErrors: { ...s.moduleErrors, [module]: msg },
      }));
    }
  },

  clearAutoError: () => set({ autoError: null }),

  runAutoIlluminate: async () => {
    if (get().autoModeRunning) return;
    const doc = get().documents.find((d) => d.id === get().activeDocId);
    if (!doc) return;

    set({
      autoModeRunning: true,
      autoError: null,
      activeAutoStage: 'cv',
      autoStagesCompleted: [],
    });

    try {
      await runAllOrchestratorStream(doc.cv.raw_text, doc.cv.diagrams, (ev) => {
        if (ev.status === 'error') {
          set({
            autoModeRunning: false,
            activeAutoStage: null,
            autoError: ev.error || `Stage ${ev.stage} failed.`,
          });
          return;
        }

        if (ev.stage === 'complete') {
          set({
            autoModeRunning: false,
            activeAutoStage: null,
            autoStagesCompleted: [...AUTO_SEQUENCE],
          });
          return;
        }

        if (ev.status === 'running') {
          set({ activeAutoStage: ev.stage });
          return;
        }

        if (ev.status === 'done') {
          set((s) => {
            const documents = s.documents.map((d) => {
              if (d.id !== doc.id) return d;
              if (ev.stage === 'summarize' && ev.data) {
                return { ...d, summary: ev.data as SummarizeResponse };
              }
              if (ev.stage === 'topics' && ev.data) {
                const tRes = ev.data as TopicsResponse;
                return { ...d, topics: tRes.topics };
              }
              if (ev.stage === 'questions' && ev.data) {
                return { ...d, questions: ev.data as QuestionsResponse };
              }
              if (ev.stage === 'search' && ev.data) {
                const sData = ev.data as {
                  pyqResults: SearchResultItem[];
                  notesResults: SearchResultItem[];
                };
                return {
                  ...d,
                  pyqResults: sData.pyqResults,
                  notesResults: sData.notesResults,
                };
              }
              if (ev.stage === 'mindmap' && ev.data) {
                return { ...d, mindMap: ev.data as MindMapResponse };
              }
              return d;
            });
            saveDocuments(documents);
            return {
              autoStagesCompleted: s.autoStagesCompleted.includes(ev.stage as AutoStage)
                ? s.autoStagesCompleted
                : [...s.autoStagesCompleted, ev.stage as AutoStage],
              documents,
            };
          });
        }
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Auto Mode orchestrator failed.';
      set({
        autoModeRunning: false,
        activeAutoStage: null,
        autoError: msg,
      });
    }
  },

  runMockManualModule: (module) => {
    set({ loadingModule: module, activeModule: module });
    setTimeout(() => {
      if (get().loadingModule === module) {
        set({ loadingModule: null });
      }
    }, 900);
  },

  runMockAutoIlluminate: () => {
    if (get().autoModeRunning) return;
    set({
      autoModeRunning: true,
      activeAutoStage: 'cv',
      autoStagesCompleted: [],
    });

    AUTO_SEQUENCE.forEach((stage, idx) => {
      setTimeout(() => {
        set({
          activeAutoStage: stage,
          autoStagesCompleted: AUTO_SEQUENCE.slice(0, idx),
        });
      }, idx * 650);
    });

    setTimeout(() => {
      set({
        autoModeRunning: false,
        activeAutoStage: null,
        autoStagesCompleted: [...AUTO_SEQUENCE],
      });
    }, AUTO_SEQUENCE.length * 650 + 250);
  },

  simulateMockUpload: (title, rawText) => {
    const base = MOCK_DOCUMENTS[0];
    const newId = `doc-custom-${Date.now()}`;
    const newDoc: WorkspaceDocument = {
      ...base,
      id: newId,
      title: title || 'Uploaded Study Note',
      subject: 'Custom Upload · Phase 1 Mock',
      uploaded_at: 'Just now',
      cv: {
        ...base.cv,
        doc_id: newId,
        title: title || 'Uploaded Study Note',
        raw_text: rawText || base.cv.raw_text,
      },
    };
    set((s) => ({
      documents: [newDoc, ...s.documents],
      activeDocId: newId,
      activeModule: 'ingest',
    }));
  },

  clearIngestError: () => set({ ingestError: null }),

  ingestNoteFromUpload: async (payload) => {
    set({ loadingModule: 'ingest', ingestError: null });
    try {
      const cv = await ingestNoteApi(payload);
      const newDoc: WorkspaceDocument = {
        id: cv.doc_id,
        title: cv.title,
        subject: payload.file ? 'Uploaded Note · CV Parsed' : 'Pasted Note',
        unit_id: payload.unitId || undefined,
        uploaded_at: 'Just now',
        cv,
        summary: null,
        topics: [],
        questions: null,
        pyqResults: [],
        notesResults: [],
        mindMap: null,
      };
      set((s) => {
        const documents = [newDoc, ...s.documents];
        saveDocuments(documents);
        return {
          documents,
          activeDocId: cv.doc_id,
          activeModule: 'ingest',
          loadingModule: null,
        };
      });
      persistCurrentSession({ activeDocId: cv.doc_id, activeModule: 'ingest' });
      return true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to process note via CV backend.';
      set({ loadingModule: null, ingestError: msg });
      return false;
    }
  },
};
});
