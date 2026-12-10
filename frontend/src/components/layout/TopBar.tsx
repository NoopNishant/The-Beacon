import React, { useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Columns2,
  Download,
  Maximize2,
  Moon,
  PanelLeftOpen,
  Save,
  Sparkles,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { useBeaconStore } from '../../store/useBeaconStore';
import { AutoStage, ModuleId } from '../../types/beacon';

const STAGE_LABELS: { id: AutoStage; label: string }[] = [
  { id: 'cv', label: 'CV Parsing' },
  { id: 'summarize', label: 'Summarizing' },
  { id: 'topics', label: 'Extracting Topics' },
  { id: 'questions', label: 'Generating Questions' },
  { id: 'search', label: 'Searching PYQs & Notes' },
  { id: 'mindmap', label: 'Building Mind Map' },
];

const MODULE_OPTIONS: { id: ModuleId; label: string }[] = [
  { id: 'ingest', label: 'Source & CV' },
  { id: 'summary', label: 'Summary' },
  { id: 'topics', label: 'Topics' },
  { id: 'quiz', label: 'Quiz & Qs' },
  { id: 'web', label: 'PYQs & Web' },
  { id: 'mindmap', label: 'Mind Map' },
];

export const TopBar: React.FC = () => {
  const {
    documents,
    activeDocId,
    sidebarOpen,
    toggleSidebar,
    viewMode,
    setViewMode,
    secondaryModule,
    setSecondaryModule,
    autoModeRunning,
    activeAutoStage,
    autoStagesCompleted,
    autoError,
    clearAutoError,
    saveAllToStorage,
    lastSavedAt,
    highlights,
    quizAnswers,
    importBundleFromJson,
    theme,
    toggleTheme,
  } = useBeaconStore();

  const importInputRef = useRef<HTMLInputElement>(null);
  const activeDoc = documents.find((d) => d.id === activeDocId);
  const showStrip = autoModeRunning || autoStagesCompleted.length > 0 || !!autoError;

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    importBundleFromJson(await file.text());
    e.target.value = '';
  };

  const handleExportJson = () => {
    if (!activeDoc) return;
    const bundle = {
      exported_at: new Date().toISOString(),
      document: activeDoc,
      highlights: highlights.filter((h) => h.doc_id === activeDoc.id),
      quizAnswers: quizAnswers[activeDoc.id] || {},
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDoc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.beacon.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <header className="shrink-0 border-b border-border-subtle bg-canvas/90 backdrop-blur-sm">
      <div className="flex h-14 items-center justify-between px-4 lg:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {!sidebarOpen && (
            <button
              onClick={toggleSidebar}
              title="Open Sidebar"
              className="rounded-lg border border-border-subtle bg-surface-elevated p-1.5 text-ink-muted transition-colors hover:text-ink"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="truncate font-serif text-lg font-medium text-ink">
                {activeDoc ? activeDoc.title : 'New Study Session'}
              </h2>
              {activeDoc && (
                <span className="hidden rounded-full border border-border-subtle bg-surface px-2.5 py-0.5 font-mono text-[11px] text-ink-muted sm:inline-block">
                  {activeDoc.subject}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            title={theme === 'day' ? 'Switch to Cozy Night Mode' : 'Switch to Warm Day Mode'}
            className="sketch-btn inline-flex items-center gap-1.5 border border-border-subtle bg-pastel-beige px-2.5 py-1.5 text-xs font-medium text-ink"
          >
            <motion.span
              key={theme}
              initial={{ rotate: -30, scale: 0.8 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 320, damping: 20 }}
              className="flex items-center"
            >
              {theme === 'day' ? (
                <Moon className="h-3.5 w-3.5 text-beacon-accent" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-beacon-glow" />
              )}
            </motion.span>
            <span className="hidden lg:inline">
              {theme === 'day' ? 'Cozy Night' : 'Warm Day'}
            </span>
          </button>

          <button
            onClick={() => importInputRef.current?.click()}
            title="Import saved note or unit (.json)"
            className="sketch-btn inline-flex items-center gap-1.5 border border-border-subtle bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-ink"
          >
            <Upload className="h-3.5 w-3.5 text-ink-muted" />
            <span className="hidden md:inline">Import</span>
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept=".json"
            onChange={handleImportFile}
            className="hidden"
          />
          {activeDoc && (
            <>
              <button
                onClick={saveAllToStorage}
                title="Save workspace to browser storage"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-beacon-accent/50"
              >
                {lastSavedAt ? (
                  <Check className="h-3.5 w-3.5 text-[#4F6B40]" />
                ) : (
                  <Save className="h-3.5 w-3.5 text-beacon-accent" />
                )}
                <span className="hidden sm:inline">
                  {lastSavedAt ? `Saved ${lastSavedAt}` : 'Save'}
                </span>
              </button>
              <button
                onClick={handleExportJson}
                title="Export study bundle (.json)"
                className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-beacon-accent/50"
              >
                <Download className="h-3.5 w-3.5 text-ink-muted" />
                <span className="hidden md:inline">Export</span>
              </button>
            </>
          )}
          {viewMode === 'split' && (
            <div className="hidden items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-elevated px-2.5 py-1 md:flex">
              <span className="font-mono text-[11px] text-ink-muted">Right Pane:</span>
              <select
                value={secondaryModule}
                onChange={(e) => setSecondaryModule(e.target.value as ModuleId)}
                className="bg-transparent font-sans text-xs font-medium text-ink focus:outline-none"
              >
                {MODULE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center rounded-lg border border-border-subtle bg-surface p-0.5">
            <button
              onClick={() => setViewMode('focused')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'focused'
                  ? 'bg-surface-elevated text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Focused</span>
            </button>
            <button
              onClick={() => setViewMode('split')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                viewMode === 'split'
                  ? 'bg-surface-elevated text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              <span>Split</span>
            </button>
          </div>
        </div>
      </div>

      {/* Auto Mode Real-Time Progress Strip */}
      <AnimatePresence>
        {showStrip && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-border-subtle bg-surface/70 px-4 py-2 lg:px-6"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 flex items-center gap-1 font-mono text-[11px] font-medium text-beacon-accent">
                <Sparkles className="h-3.5 w-3.5" />
                {autoModeRunning ? 'Illuminating:' : 'Illuminated:'}
              </span>
              {STAGE_LABELS.map((stage, idx) => {
                const isDone = autoStagesCompleted.includes(stage.id);
                const isActive = activeAutoStage === stage.id;
                return (
                  <React.Fragment key={stage.id}>
                    <div
                      className={`flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] transition-all ${
                        isActive
                          ? 'border-beacon-accent bg-beacon-accent text-surface-elevated shadow-sm'
                          : isDone
                            ? 'border-beacon-glow/50 bg-surface-elevated text-ink'
                            : 'border-border-subtle bg-canvas/60 text-ink-muted'
                      }`}
                    >
                      {isDone && <CheckCircle2 className="h-3 w-3 text-beacon-accent" />}
                      {isActive && (
                        <span className="h-2 w-2 animate-pulse rounded-full bg-surface-elevated" />
                      )}
                      <span>{stage.label}</span>
                    </div>
                    {idx < STAGE_LABELS.length - 1 && (
                      <span className="text-xs text-ink-muted/50">→</span>
                    )}
                  </React.Fragment>
                );
              })}
              {autoError && (
                <div className="ml-auto flex items-center gap-2 rounded-lg border border-beacon-accent/50 bg-highlight-clay/40 px-2.5 py-1 text-[11px] text-ink">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 text-beacon-accent" />
                  <span>{autoError}</span>
                  <button
                    onClick={clearAutoError}
                    className="text-ink-muted hover:text-ink"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
