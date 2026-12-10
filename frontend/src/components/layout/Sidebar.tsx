import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  FilePlus2,
  FileText,
  Folder,
  FolderPlus,
  Globe2,
  HelpCircle,
  Highlighter,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Moon,
  PanelLeftClose,
  Plus,
  Sun,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import { useBeaconStore } from '../../store/useBeaconStore';
import { ExportedUnitBundle, HighlightColor, StudyUnit, TopicItem, WorkspaceDocument } from '../../types/beacon';
import { SketchDeskLamp3D } from '../motion/SketchElements3D';
import { City3DViewport, CityTopicSlot } from '../modules/City3DViewport';

const COLOR_DOT: Record<HighlightColor, string> = {
  gold: 'bg-[#E5C158]',
  clay: 'bg-[#D98C70]',
  sage: 'bg-[#8FA97E]',
};

const COLOR_BORDER: Record<HighlightColor, string> = {
  gold: 'border-l-[#E5C158]',
  clay: 'border-l-[#D98C70]',
  sage: 'border-l-[#8FA97E]',
};

export const Sidebar: React.FC = () => {
  const {
    documents,
    units,
    activeDocId,
    sidebarOpen,
    highlights,
    quizAnswers,
    setActiveDoc,
    deleteDoc,
    createUnit,
    deleteUnit,
    assignDocToUnit,
    importBundleFromJson,
    startFreshNote,
    toggleSidebar,
    setZoomedDiagramId,
    jumpToHighlight,
    removeHighlight,
    theme,
    toggleTheme,
    cityState,
    addCityFloor,
    addCityBuilding,
    toggleTopicMastered,
    setSelectedTopicId,
    setActiveModule,
  } = useBeaconStore();

  const [activeTab, setActiveTab] = useState<'library' | 'diagrams' | 'highlights' | 'city'>('library');
  const [cityExpanded, setCityExpanded] = useState(false);
  const [inspectedTopicKey, setInspectedTopicKey] = useState<string | null>(null);
  const [showNewUnit, setShowNewUnit] = useState(false);
  const [newUnitName, setNewUnitName] = useState('');
  const [collapsedUnits, setCollapsedUnits] = useState<Record<string, boolean>>({});
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const activeDoc = documents.find((d) => d.id === activeDocId);
  const docHighlights = activeDoc
    ? highlights.filter((h) => h.doc_id === activeDoc.id)
    : [];
  const diagramCount = activeDoc?.cv.diagrams.length ?? 0;

  const allCityTopics: (TopicItem & { docTitle: string; docId: string; uniqueKey: string })[] = [];
  documents.forEach((doc) => {
    doc.topics.forEach((t) => {
      allCityTopics.push({
        ...t,
        docTitle: doc.title,
        docId: doc.id,
        uniqueKey: `${doc.id}::${t.id}`,
      });
    });
  });
  const cityTopicSlots: CityTopicSlot[] = allCityTopics.map((t) => ({
    uniqueKey: t.uniqueKey,
    name: t.name,
    docTitle: t.docTitle,
    mastered: cityState.masteredTopicIds.includes(t.uniqueKey),
  }));
  const totalBuildings = 116 + cityState.extraBuildings;
  const floorsPerBuilding = 2 + cityState.extraFloors;
  const inspectedTopic = allCityTopics.find((t) => t.uniqueKey === inspectedTopicKey) || null;

  const handleCreateUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUnitName.trim()) return;
    createUnit(newUnitName.trim());
    setNewUnitName('');
    setShowNewUnit(false);
  };

  const handleExportUnit = (unit: StudyUnit, unitDocs: WorkspaceDocument[]) => {
    const docIds = new Set(unitDocs.map((d) => d.id));
    const unitQuiz: Record<string, Record<number, number>> = {};
    unitDocs.forEach((d) => {
      if (quizAnswers[d.id]) unitQuiz[d.id] = quizAnswers[d.id];
    });
    const bundle: ExportedUnitBundle = {
      kind: 'beacon-unit',
      exported_at: new Date().toISOString(),
      unit,
      documents: unitDocs,
      highlights: highlights.filter((h) => docIds.has(h.doc_id)),
      quizAnswers: unitQuiz,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${unit.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.beacon-unit.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importBundleFromJson(text);
    setImportMsg(res.message);
    setTimeout(() => setImportMsg(null), 3500);
    e.target.value = '';
  };

  const renderDocCard = (doc: WorkspaceDocument) => {
    const isActive = doc.id === activeDoc?.id;
    return (
      <div
        key={doc.id}
        onClick={() => setActiveDoc(doc.id)}
        className={`group cursor-pointer rounded-xl border p-2.5 text-left transition-all ${
          isActive
            ? 'border-beacon-accent/50 bg-surface-elevated shadow-editorial'
            : 'border-border-subtle bg-canvas/50 hover:bg-surface-elevated/80'
        }`}
      >
        <div className="flex items-start gap-2">
          <FileText
            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
              isActive ? 'text-beacon-accent' : 'text-ink-muted'
            }`}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-1">
              <p className="truncate font-serif text-xs font-medium text-ink">
                {doc.title}
              </p>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  deleteDoc(doc.id);
                }}
                title="Delete note"
                className="rounded p-0.5 text-ink-muted opacity-0 transition-opacity hover:text-beacon-accent group-hover:opacity-100"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
            <div className="mt-1 flex items-center justify-between font-mono text-[10px] text-ink-muted">
              <span>{doc.cv.diagrams.length} fig</span>
              <span>{doc.uploaded_at}</span>
            </div>
            {units.length > 0 && (
              <div className="mt-1.5" onClick={(e) => e.stopPropagation()}>
                <select
                  value={doc.unit_id || ''}
                  onChange={(e) => assignDocToUnit(doc.id, e.target.value || undefined)}
                  className="w-full rounded border border-border-subtle bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-muted focus:border-beacon-accent focus:outline-none"
                >
                  <option value="">Ungrouped</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      Unit: {u.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const ungroupedDocs = documents.filter(
    (d) => !d.unit_id || !units.some((u) => u.id === d.unit_id)
  );

  return (
    <AnimatePresence initial={false}>
      {sidebarOpen && (
        <motion.aside
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: 260, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          className="flex h-full shrink-0 flex-col overflow-hidden border-r border-border-subtle bg-surface"
        >
          {/* Brand Header */}
          <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-3 w-3 items-center justify-center">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-beacon-glow opacity-55" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-beacon-accent" />
              </span>
              <div>
                <h1 className="font-serif text-base font-semibold leading-none tracking-tight text-ink">
                  The Beacon
                </h1>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                  Exam Workspace
                </p>
              </div>
            </div>
            <button
              onClick={toggleSidebar}
              title="Collapse Sidebar"
              className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-canvas hover:text-ink"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>

          {/* Section Switcher */}
          <div className="grid grid-cols-4 gap-1 border-b border-border-subtle bg-surface p-1.5">
            <button
              onClick={() => setActiveTab('library')}
              className={`flex flex-col items-center gap-1 rounded-md py-1.5 text-[10px] font-medium transition-colors ${
                activeTab === 'library'
                  ? 'bg-surface-elevated text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Notes ({documents.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('diagrams')}
              className={`flex flex-col items-center gap-1 rounded-md py-1.5 text-[10px] font-medium transition-colors ${
                activeTab === 'diagrams'
                  ? 'bg-surface-elevated text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5" />
              <span>Fig ({diagramCount})</span>
            </button>
            <button
              onClick={() => setActiveTab('highlights')}
              className={`flex flex-col items-center gap-1 rounded-md py-1.5 text-[10px] font-medium transition-colors ${
                activeTab === 'highlights'
                  ? 'bg-surface-elevated text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Highlighter className="h-3.5 w-3.5" />
              <span>Vault ({docHighlights.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('city')}
              className={`flex flex-col items-center gap-1 rounded-md py-1.5 text-[10px] font-medium transition-colors ${
                activeTab === 'city'
                  ? 'bg-surface-elevated text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Building2 className="h-3.5 w-3.5 text-beacon-accent" />
              <span>City</span>
            </button>
          </div>

          {/* Sidebar Body */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {activeTab === 'library' && (
              <>
                <div className="flex items-center justify-between gap-1 px-0.5">
                  <button
                    onClick={startFreshNote}
                    className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface-elevated px-2 py-1 font-mono text-[10px] font-medium text-beacon-accent hover:border-beacon-accent/50"
                  >
                    <FilePlus2 className="h-3 w-3" />
                    <span>New</span>
                  </button>
                  <button
                    onClick={() => setShowNewUnit((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface-elevated px-2 py-1 font-mono text-[10px] font-medium text-ink hover:border-beacon-accent/50"
                  >
                    <FolderPlus className="h-3 w-3 text-beacon-accent" />
                    <span>Unit</span>
                  </button>
                  <button
                    onClick={() => importInputRef.current?.click()}
                    title="Import saved note or unit (.json)"
                    className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface-elevated px-2 py-1 font-mono text-[10px] font-medium text-ink-muted hover:text-ink"
                  >
                    <Upload className="h-3 w-3" />
                    <span>Import</span>
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept=".json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                </div>

                {importMsg && (
                  <p className="rounded-lg border border-beacon-accent/40 bg-surface-elevated px-2.5 py-1.5 font-mono text-[10px] text-ink">
                    {importMsg}
                  </p>
                )}

                {showNewUnit && (
                  <form
                    onSubmit={handleCreateUnit}
                    className="flex items-center gap-1 rounded-lg border border-border-subtle bg-surface-elevated p-1.5"
                  >
                    <input
                      type="text"
                      value={newUnitName}
                      onChange={(e) => setNewUnitName(e.target.value)}
                      placeholder="Unit name…"
                      autoFocus
                      className="min-w-0 flex-1 bg-transparent px-1.5 text-xs text-ink placeholder:text-ink-muted focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded bg-beacon-accent px-2 py-1 font-mono text-[10px] font-medium text-surface-elevated"
                    >
                      Add
                    </button>
                  </form>
                )}

                {/* Units / Folders */}
                {units.map((unit) => {
                  const unitDocs = documents.filter((d) => d.unit_id === unit.id);
                  const isCollapsed = !!collapsedUnits[unit.id];
                  return (
                    <div
                      key={unit.id}
                      className="rounded-xl border border-border-subtle bg-canvas/40 p-2 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <button
                          onClick={() =>
                            setCollapsedUnits((s) => ({
                              ...s,
                              [unit.id]: !s[unit.id],
                            }))
                          }
                          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                        >
                          {isCollapsed ? (
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                          )}
                          <Folder className="h-3.5 w-3.5 shrink-0 text-beacon-accent" />
                          <span className="truncate font-serif text-xs font-semibold text-ink">
                            {unit.name}
                          </span>
                          <span className="font-mono text-[10px] text-ink-muted">
                            ({unitDocs.length})
                          </span>
                        </button>
                        <div className="flex items-center gap-0.5">
                          <button
                            onClick={() => handleExportUnit(unit, unitDocs)}
                            title="Export entire unit (.json)"
                            className="rounded p-1 text-ink-muted hover:bg-surface hover:text-beacon-accent"
                          >
                            <Download className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => deleteUnit(unit.id)}
                            title="Delete unit (keeps notes)"
                            className="rounded p-1 text-ink-muted hover:bg-surface hover:text-beacon-accent"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      {!isCollapsed && (
                        <div className="space-y-1.5 pl-1">
                          {unitDocs.length === 0 ? (
                            <p className="py-1 text-center font-mono text-[10px] text-ink-muted">
                              Empty unit
                            </p>
                          ) : (
                            unitDocs.map(renderDocCard)
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Ungrouped Notes */}
                {documents.length === 0 && units.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border-subtle p-4 text-center text-xs text-ink-muted">
                    No saved notes yet. Upload, paste, or import a saved session/unit.
                  </p>
                ) : (
                  ungroupedDocs.length > 0 && (
                    <div className="space-y-1.5">
                      {units.length > 0 && (
                        <div className="px-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                          Ungrouped Notes
                        </div>
                      )}
                      {ungroupedDocs.map(renderDocCard)}
                    </div>
                  )
                )}
              </>
            )}

            {activeTab === 'diagrams' && (
              <>
                <div className="px-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  Extracted Diagrams (OpenCV)
                </div>
                {!activeDoc || activeDoc.cv.diagrams.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border-subtle p-4 text-center text-xs text-ink-muted">
                    No diagrams extracted for this document yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5">
                    {activeDoc.cv.diagrams.map((diag) => (
                      <button
                        key={diag.id}
                        onClick={() => setZoomedDiagramId(diag.id)}
                        className="group relative overflow-hidden rounded-xl border border-border-subtle bg-surface-elevated p-2 text-left transition-all hover:border-beacon-accent/60 hover:shadow-editorial"
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-canvas">
                          <img
                            src={diag.url}
                            alt={diag.caption}
                            className="h-full w-full object-contain p-1 transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                          <span className="absolute right-1.5 top-1.5 rounded-md bg-ink/75 p-1 text-surface-elevated opacity-0 transition-opacity group-hover:opacity-100">
                            <ZoomIn className="h-3 w-3" />
                          </span>
                        </div>
                        <p className="mt-2 line-clamp-2 text-[11px] font-medium leading-snug text-ink">
                          {diag.caption}
                        </p>
                        <span className="mt-1 inline-block font-mono text-[10px] text-ink-muted">
                          Page {diag.page_num} · Click to zoom
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {activeTab === 'highlights' && (
              <>
                <div className="px-1 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                  Highlights Vault
                </div>
                {docHighlights.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border-subtle p-4 text-center text-xs text-ink-muted">
                    Select text in Source Notes, Summary, or Preview Drawer to save highlights.
                  </p>
                ) : (
                  docHighlights.map((hl) => (
                    <div
                      key={hl.id}
                      onClick={() => jumpToHighlight(hl)}
                      className={`group cursor-pointer rounded-xl border border-border-subtle border-l-4 ${COLOR_BORDER[hl.color]} bg-surface-elevated p-2.5 transition-all hover:shadow-editorial`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className={`h-2 w-2 rounded-full ${COLOR_DOT[hl.color]}`} />
                          <span className="font-mono text-[10px] uppercase text-ink-muted">
                            {hl.source_module}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="font-mono text-[10px] text-ink-muted">
                            {hl.created_at}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeHighlight(hl.id);
                            }}
                            title="Delete highlight"
                            className="rounded p-0.5 text-ink-muted opacity-0 transition-opacity hover:text-beacon-accent group-hover:opacity-100"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <p className="mt-1.5 line-clamp-3 font-serif text-xs italic leading-relaxed text-ink">
                        “{hl.text}”
                      </p>
                      {hl.note && (
                        <p className="mt-1.5 rounded-md bg-canvas px-2 py-1 text-[11px] text-ink-muted">
                          {hl.note}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </>
            )}

            {activeTab === 'city' && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-ink-muted">
                    3D Study City
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={toggleTheme}
                      title="Toggle City Night / Day View"
                      className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] text-ink hover:border-beacon-accent/50"
                    >
                      {theme === 'night' ? (
                        <Sun className="h-3 w-3 text-beacon-glow" />
                      ) : (
                        <Moon className="h-3 w-3 text-beacon-accent" />
                      )}
                      <span>{theme === 'night' ? 'Day' : 'Night'}</span>
                    </button>
                    <button
                      onClick={() => setCityExpanded(true)}
                      title="Expand full-screen 3D City"
                      className="inline-flex items-center gap-1 rounded-md border border-border-subtle bg-surface-elevated px-2 py-0.5 font-mono text-[10px] text-beacon-accent hover:border-beacon-accent/50"
                    >
                      <Maximize2 className="h-3 w-3" />
                      <span>Expand</span>
                    </button>
                  </div>
                </div>

                <City3DViewport
                  totalBuildings={totalBuildings}
                  floorsPerBuilding={floorsPerBuilding}
                  topics={cityTopicSlots}
                  selectedTopicKey={inspectedTopicKey}
                  onSelectTopic={setInspectedTopicKey}
                  isNight={theme === 'night'}
                  heightClass="h-[250px]"
                />

                <div className="grid grid-cols-2 gap-1.5">
                  <div className="rounded-lg border border-border-subtle bg-pastel-yellow/25 px-2 py-1.5">
                    <span className="font-mono text-[9px] uppercase text-ink-muted">Lit Topics</span>
                    <p className="font-serif text-sm font-semibold text-ink">{allCityTopics.length}</p>
                  </div>
                  <div className="rounded-lg border border-border-subtle bg-pastel-green/25 px-2 py-1.5">
                    <span className="font-mono text-[9px] uppercase text-ink-muted">Mastered</span>
                    <p className="font-serif text-sm font-semibold text-ink">
                      {allCityTopics.filter((t) => cityState.masteredTopicIds.includes(t.uniqueKey)).length}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={addCityFloor}
                    className="sketch-btn inline-flex items-center justify-center gap-1 border border-border-subtle bg-pastel-yellow/40 py-1.5 font-mono text-[10px] font-medium text-ink"
                  >
                    <Layers className="h-3 w-3 text-beacon-accent" />
                    <span>+ Floor</span>
                  </button>
                  <button
                    onClick={addCityBuilding}
                    className="sketch-btn inline-flex items-center justify-center gap-1 border border-border-subtle bg-pastel-green/40 py-1.5 font-mono text-[10px] font-medium text-ink"
                  >
                    <Plus className="h-3 w-3" />
                    <span>+ Building</span>
                  </button>
                </div>

                {inspectedTopic && (
                  <div className="rounded-xl border border-beacon-accent/50 bg-surface-elevated p-2.5 space-y-2">
                    <p className="truncate font-mono text-[9px] text-ink-muted">
                      {inspectedTopic.docTitle}
                    </p>
                    <p className="font-serif text-xs font-semibold text-ink">
                      {inspectedTopic.name}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      <button
                        onClick={() => toggleTopicMastered(inspectedTopic.uniqueKey)}
                        className="inline-flex items-center gap-1 rounded border border-border-subtle bg-pastel-green/40 px-2 py-0.5 font-mono text-[10px] text-ink"
                      >
                        {cityState.masteredTopicIds.includes(inspectedTopic.uniqueKey) ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Award className="h-3 w-3 text-beacon-accent" />
                        )}
                        <span>
                          {cityState.masteredTopicIds.includes(inspectedTopic.uniqueKey)
                            ? 'Mastered'
                            : 'Master'}
                        </span>
                      </button>
                      <button
                        onClick={() => {
                          setActiveDoc(inspectedTopic.docId);
                          setSelectedTopicId(inspectedTopic.id);
                          setActiveModule('quiz');
                        }}
                        className="inline-flex items-center gap-1 rounded border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[10px] text-ink"
                      >
                        <HelpCircle className="h-3 w-3 text-beacon-accent" />
                        <span>Quiz</span>
                      </button>
                      <button
                        onClick={() => {
                          setActiveDoc(inspectedTopic.docId);
                          setSelectedTopicId(inspectedTopic.id);
                          setActiveModule('web');
                        }}
                        className="inline-flex items-center gap-1 rounded border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[10px] text-ink"
                      >
                        <Globe2 className="h-3 w-3 text-beacon-accent" />
                        <span>PYQs</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Full-screen Expanded 3D City Modal */}
          <AnimatePresence>
            {cityExpanded && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setCityExpanded(false)}
                className="fixed inset-0 z-50 flex items-center justify-center p-4 lg:p-8 backdrop-blur-xs"
                style={{ backgroundColor: 'rgba(20, 16, 14, 0.45)' }}
              >
                <motion.div
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.95, opacity: 0 }}
                  onClick={(e) => e.stopPropagation()}
                  className="sketch-card w-full max-w-6xl border border-border-subtle bg-surface-elevated p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-beacon-accent" />
                      <h3 className="font-serif text-lg font-medium text-ink">
                        Study Metropolis — {totalBuildings} Buildings · {floorsPerBuilding}+ Floors
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={toggleTheme}
                        className="sketch-btn inline-flex items-center gap-1 border border-border-subtle bg-pastel-beige px-3 py-1 text-xs font-medium text-ink"
                      >
                        {theme === 'night' ? (
                          <Sun className="h-3.5 w-3.5 text-beacon-glow" />
                        ) : (
                          <Moon className="h-3.5 w-3.5 text-beacon-accent" />
                        )}
                        <span>{theme === 'night' ? 'Day View' : 'Night View'}</span>
                      </button>
                      <button
                        onClick={addCityFloor}
                        className="sketch-btn inline-flex items-center gap-1 border border-border-subtle bg-pastel-yellow/50 px-3 py-1 text-xs font-medium text-ink"
                      >
                        <Layers className="h-3.5 w-3.5 text-beacon-accent" />
                        <span>+ Add Floor</span>
                      </button>
                      <button
                        onClick={addCityBuilding}
                        className="sketch-btn inline-flex items-center gap-1 border border-border-subtle bg-pastel-green/50 px-3 py-1 text-xs font-medium text-ink"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>+ Add Building</span>
                      </button>
                      <button
                        onClick={() => setCityExpanded(false)}
                        className="rounded-lg p-1.5 text-ink-muted hover:bg-surface hover:text-ink"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <City3DViewport
                    totalBuildings={totalBuildings}
                    floorsPerBuilding={floorsPerBuilding}
                    topics={cityTopicSlots}
                    selectedTopicKey={inspectedTopicKey}
                    onSelectTopic={setInspectedTopicKey}
                    isNight={theme === 'night'}
                    heightClass="h-[72vh]"
                  />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Cozy 3D Sketch Desk Lamp Footer */}
          <div className="flex items-center justify-between border-t border-border-subtle bg-canvas/40 px-3 py-2">
            <div className="min-w-0">
              <p className="font-serif text-xs font-medium text-ink">
                {theme === 'night' ? 'Cozy Night Desk' : 'Warm Study Desk'}
              </p>
              <p className="font-mono text-[10px] text-ink-muted">
                All progress auto-saved
              </p>
            </div>
            <SketchDeskLamp3D isNight={theme === 'night'} className="scale-75 origin-right" />
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
