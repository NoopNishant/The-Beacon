import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  FolderPlus,
  RotateCcw,
  RotateCw,
  ScanSearch,
  Type,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import { useBeaconStore } from '../../store/useBeaconStore';
import { Region } from '../../types/beacon';
import { BeaconPulseLoader } from '../motion/BeaconPulseLoader';
import { EditorialRevealGroup, EditorialRevealItem } from '../motion/EditorialReveal';
import {
  SketchBookStack3D,
  SketchDeskLamp3D,
  SketchStickyNote3D,
} from '../motion/SketchElements3D';
import { HighlightedText, HighlighterLayer } from './HighlighterLayer';

const REGION_STYLE: Record<
  Region['type'],
  { stroke: string; fill: string; badgeBg: string; label: string }
> = {
  text: {
    stroke: '#C47347',
    fill: 'rgba(196, 115, 71, 0.08)',
    badgeBg: '#C47347',
    label: 'TEXT',
  },
  formula: {
    stroke: '#D9A05B',
    fill: 'rgba(217, 160, 91, 0.12)',
    badgeBg: '#D9A05B',
    label: 'FORMULA',
  },
  diagram: {
    stroke: '#6F8B5E',
    fill: 'rgba(197, 212, 184, 0.22)',
    badgeBg: '#6F8B5E',
    label: 'DIAGRAM',
  },
};

export const NoteIngestion: React.FC = () => {
  const {
    documents,
    units,
    activeDocId,
    cvInspectorOpen,
    toggleCvInspector,
    loadingModule,
    ingestError,
    clearIngestError,
    ingestNoteFromUpload,
    createUnit,
    importBundleFromJson,
    loadSampleWorkspace,
    theme,
  } = useBeaconStore();

  const activeDoc = documents.find((d) => d.id === activeDocId);
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [sourceViewMode, setSourceViewMode] = useState<'pages' | 'native_pdf'>('pages');
  const [pageRotations, setPageRotations] = useState<Record<number, number>>({});
  const [showUploadBox, setShowUploadBox] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [pasteTitle, setPasteTitle] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [newUnitInline, setNewUnitInline] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const bundleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setActivePageIdx(0);
    setSourceViewMode('pages');
    setPageRotations({});
  }, [activeDoc?.id]);

  const currentPageNum = activeDoc?.cv.pages[activePageIdx]?.page_num ?? 1;
  const currentRotation = pageRotations[currentPageNum] || 0;
  const rotatePage = (delta: number) => {
    setPageRotations((prev) => ({
      ...prev,
      [currentPageNum]: ((prev[currentPageNum] || 0) + delta + 360) % 360,
    }));
  };
  const resetPageRotation = () => {
    setPageRotations((prev) => ({ ...prev, [currentPageNum]: 0 }));
  };

  const page = activeDoc
    ? activeDoc.cv.pages[activePageIdx] || activeDoc.cv.pages[0]
    : undefined;

  if (loadingModule === 'ingest') {
    return (
      <div className="flex h-full items-center justify-center">
        <BeaconPulseLoader label="Running OpenCV layout segmentation & EasyOCR…" size="lg" />
      </div>
    );
  }

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && !pasteText.trim()) return;
    let resolvedUnitId = selectedUnitId || undefined;
    if (selectedUnitId === '__new__' && newUnitInline.trim()) {
      resolvedUnitId = createUnit(newUnitInline.trim()).id;
    }
    const ok = await ingestNoteFromUpload({
      file: selectedFile || undefined,
      rawText: pasteText.trim() || undefined,
      title: pasteTitle.trim() || undefined,
      unitId: resolvedUnitId,
    });
    if (ok) {
      setSelectedFile(null);
      setPasteTitle('');
      setPasteText('');
      setNewUnitInline('');
      setShowUploadBox(false);
    }
  };

  const handleImportBundle = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    importBundleFromJson(await file.text());
    e.target.value = '';
  };

  const handleLoadPublicDemoPng = async () => {
    const res = await fetch('/demo_files/sample_thermo_note.png');
    const blob = await res.blob();
    const file = new File([blob], 'sample_thermo_note.png', { type: 'image/png' });
    await ingestNoteFromUpload({
      file,
      title: 'Thermodynamics — Carnot Cycle (CV Scan)',
    });
  };

  const handleLoadPublicDemoTxt = async () => {
    const res = await fetch('/demo_files/os_deadlocks_notes.txt');
    const text = await res.text();
    await ingestNoteFromUpload({
      rawText: text,
      title: "Operating Systems — Deadlocks & Banker's Algorithm",
    });
  };

  const handleLoadPublicDemoUnit = async () => {
    const res = await fetch('/demo_files/os_unit_demo.beacon-unit.json');
    const json = await res.text();
    importBundleFromJson(json);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  if (!activeDoc) {
    return (
      <EditorialRevealGroup className="mx-auto max-w-2xl space-y-5 py-4 pb-24">
        <EditorialRevealItem className="text-center">
          <div className="mb-2 flex items-center justify-center gap-4">
            <SketchBookStack3D />
            <SketchDeskLamp3D isNight={theme === 'night'} />
            <SketchStickyNote3D />
          </div>
          <h3 className="font-serif text-2xl font-medium text-ink">
            Start a Fresh Study Session
          </h3>
          <p className="mt-1.5 text-sm text-ink-muted">
            Upload a handwritten/printed note image, 50-page PDF, PPT, or Word doc, or paste raw lecture text. Everything you generate and highlight is saved automatically.
          </p>
        </EditorialRevealItem>

        {ingestError && (
          <EditorialRevealItem className="flex items-start justify-between gap-3 rounded-2xl border border-beacon-accent/50 bg-highlight-clay/40 p-4 text-xs text-ink">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-beacon-accent" />
              <div>
                <p className="font-medium">CV Ingestion Error</p>
                <p className="mt-0.5 text-ink-muted">{ingestError}</p>
              </div>
            </div>
            <button onClick={clearIngestError} className="p-1 text-ink-muted hover:text-ink">
              <X className="h-3.5 w-3.5" />
            </button>
          </EditorialRevealItem>
        )}

        <EditorialRevealItem className="sketch-card border border-border-subtle bg-surface-elevated p-6">
          <form onSubmit={handleUploadSubmit} className="space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                isDragging
                  ? 'border-beacon-accent bg-beacon-accent/5'
                  : 'border-border-subtle bg-canvas hover:border-beacon-accent/50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.pdf,.ppt,.pptx,.doc,.docx,.txt,.md"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <UploadCloud className="mb-2.5 h-8 w-8 text-beacon-accent" />
              {selectedFile ? (
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-medium text-ink">
                    {selectedFile.name}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFile(null);
                    }}
                    className="rounded px-1.5 py-0.5 font-mono text-[10px] text-beacon-accent hover:bg-surface"
                  >
                    Clear
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-sm font-medium text-ink">
                    Drop a scanned note or PDF here, or{' '}
                    <span className="text-beacon-accent underline">browse files</span>
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-ink-muted">
                    Supports .png · .jpg · .pdf (up to 50 pages) · .ppt/.pptx · .doc/.docx · .txt
                  </p>
                </>
              )}
            </div>

            <input
              type="text"
              value={pasteTitle}
              onChange={(e) => setPasteTitle(e.target.value)}
              placeholder="Note title (e.g., Operating Systems — Deadlocks)"
              className="w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-beacon-accent focus:outline-none"
            />
            <textarea
              rows={5}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Or paste your raw study notes here…"
              className="w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-beacon-accent focus:outline-none"
            />

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-canvas px-3 py-2">
                <FolderPlus className="h-4 w-4 shrink-0 text-beacon-accent" />
                <select
                  value={selectedUnitId}
                  onChange={(e) => setSelectedUnitId(e.target.value)}
                  className="w-full bg-transparent text-xs text-ink focus:outline-none"
                >
                  <option value="">No Unit / Folder (Ungrouped)</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      Unit: {u.name}
                    </option>
                  ))}
                  <option value="__new__">+ Create New Unit / Folder…</option>
                </select>
              </div>
              {selectedUnitId === '__new__' && (
                <input
                  type="text"
                  value={newUnitInline}
                  onChange={(e) => setNewUnitInline(e.target.value)}
                  placeholder="New unit name (e.g., Unit 1: OS)"
                  className="w-full rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-beacon-accent focus:outline-none"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => bundleInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 font-mono text-[11px] text-beacon-accent underline hover:brightness-90"
                >
                  <Upload className="h-3 w-3" />
                  <span>Import saved unit / session (.json)</span>
                </button>
                <input
                  ref={bundleInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleImportBundle}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={loadSampleWorkspace}
                  className="font-mono text-[11px] text-ink-muted underline hover:text-ink"
                >
                  Load demo
                </button>
              </div>
              <button
                type="submit"
                disabled={!selectedFile && !pasteText.trim()}
                className="rounded-xl bg-beacon-accent px-5 py-2.5 text-xs font-semibold text-surface-elevated shadow-sm hover:brightness-105 disabled:opacity-50"
              >
                Ingest & Open Workspace
              </button>
            </div>
          </form>
        </EditorialRevealItem>

        <EditorialRevealItem className="rounded-2xl border border-border-subtle bg-surface/60 p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
              Ready-to-Run Demo Files
            </span>
            <span className="font-mono text-[10px] text-ink-muted">
              Click any file to load it immediately
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleLoadPublicDemoPng}
              className="sketch-card border border-border-subtle bg-pastel-red/25 p-3 text-left"
            >
              <p className="font-mono text-[11px] font-medium text-ink">
                sample_thermo_note.png
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                Scanned note → Run OpenCV &amp; CV Inspector
              </p>
            </button>
            <button
              type="button"
              onClick={handleLoadPublicDemoTxt}
              className="sketch-card border border-border-subtle bg-pastel-green/25 p-3 text-left"
            >
              <p className="font-mono text-[11px] font-medium text-ink">
                os_deadlocks_notes.txt
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                Raw OS notes → Test Illuminate All
              </p>
            </button>
            <button
              type="button"
              onClick={handleLoadPublicDemoUnit}
              className="sketch-card border border-border-subtle bg-pastel-yellow/30 p-3 text-left"
            >
              <p className="font-mono text-[11px] font-medium text-ink">
                os_unit_demo.beacon-unit.json
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                Full Unit 1 folder + quiz &amp; highlights
              </p>
            </button>
          </div>
        </EditorialRevealItem>
      </EditorialRevealGroup>
    );
  }

  return (
    <EditorialRevealGroup className="space-y-5 pb-24">
      {/* Header Bar */}
      <EditorialRevealItem className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface-elevated p-4 shadow-editorial">
        <div>
          <div className="flex items-center gap-2">
            <ScanSearch className="h-4 w-4 text-beacon-accent" />
            <h3 className="font-serif text-lg font-medium text-ink">
              Source Note & CV Layout Inspector
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            OpenCV contour segmentation classifies text, formulas, and diagrams with per-region OCR confidence.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              clearIngestError();
              setShowUploadBox((v) => !v);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-border-subtle bg-canvas px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-surface"
          >
            <FileUp className="h-3.5 w-3.5 text-beacon-accent" />
            <span>Upload / Paste Note</span>
          </button>

          <button
            onClick={toggleCvInspector}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
              cvInspectorOpen
                ? 'border-beacon-accent bg-beacon-accent text-surface-elevated'
                : 'border-border-subtle bg-canvas text-ink-muted hover:text-ink'
            }`}
          >
            {cvInspectorOpen ? (
              <Eye className="h-3.5 w-3.5" />
            ) : (
              <EyeOff className="h-3.5 w-3.5" />
            )}
            <span>CV Inspector</span>
          </button>
        </div>
      </EditorialRevealItem>

      {/* Backend Error Banner */}
      {ingestError && (
        <EditorialRevealItem className="flex items-start justify-between gap-3 rounded-2xl border border-beacon-accent/50 bg-highlight-clay/40 p-4 text-xs text-ink">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-beacon-accent" />
            <div>
              <p className="font-medium">CV Ingestion Error</p>
              <p className="mt-0.5 text-ink-muted">{ingestError}</p>
            </div>
          </div>
          <button
            onClick={clearIngestError}
            className="rounded p-1 text-ink-muted hover:bg-surface hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </EditorialRevealItem>
      )}

      {/* Real Upload / Paste Drawer */}
      {showUploadBox && (
        <EditorialRevealItem className="rounded-2xl border border-beacon-accent/40 bg-surface-elevated p-4 shadow-editorial">
          <form onSubmit={handleUploadSubmit} className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-beacon-accent">
                POST /api/cv/ingest · OpenCV + PyMuPDF + EasyOCR
              </span>
              <span className="font-mono text-[11px] text-ink-muted">
                .png · .jpg · .pdf (50p) · .ppt/.pptx · .doc/.docx
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
                isDragging
                  ? 'border-beacon-accent bg-beacon-accent/5'
                  : 'border-border-subtle bg-canvas hover:border-beacon-accent/50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.pdf,.ppt,.pptx,.doc,.docx,.txt,.md"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="hidden"
              />
              <UploadCloud className="mb-2 h-6 w-6 text-beacon-accent" />
              {selectedFile ? (
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-medium text-ink">
                    {selectedFile.name}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedFile(null);
                    }}
                    className="rounded px-1.5 py-0.5 font-mono text-[10px] text-beacon-accent hover:bg-surface"
                  >
                    Clear
                  </button>
                </div>
              ) : (
                <p className="text-xs text-ink-muted">
                  Drag & drop a scanned note image or PDF here, or{' '}
                  <span className="font-medium text-beacon-accent underline">browse</span>
                </p>
              )}
            </div>

            <input
              type="text"
              value={pasteTitle}
              onChange={(e) => setPasteTitle(e.target.value)}
              placeholder="Optional title (e.g., Fluid Mechanics — Bernoulli Derivation)"
              className="w-full rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-beacon-accent focus:outline-none"
            />
            <textarea
              rows={3}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Or paste raw lecture notes directly (if no file is selected)…"
              className="w-full rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-beacon-accent focus:outline-none"
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-canvas px-3 py-1.5">
                <FolderPlus className="h-3.5 w-3.5 shrink-0 text-beacon-accent" />
                <select
                  value={selectedUnitId}
                  onChange={(e) => setSelectedUnitId(e.target.value)}
                  className="w-full bg-transparent text-xs text-ink focus:outline-none"
                >
                  <option value="">No Unit / Folder (Ungrouped)</option>
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      Unit: {u.name}
                    </option>
                  ))}
                  <option value="__new__">+ Create New Unit / Folder…</option>
                </select>
              </div>
              {selectedUnitId === '__new__' && (
                <input
                  type="text"
                  value={newUnitInline}
                  onChange={(e) => setNewUnitInline(e.target.value)}
                  placeholder="New unit name…"
                  className="w-full rounded-xl border border-border-subtle bg-canvas px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-beacon-accent focus:outline-none"
                />
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowUploadBox(false)}
                className="rounded-xl px-3 py-1.5 text-xs font-medium text-ink-muted hover:bg-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedFile && !pasteText.trim()}
                className="rounded-xl bg-beacon-accent px-4 py-1.5 text-xs font-semibold text-surface-elevated hover:brightness-105 disabled:opacity-50"
              >
                Run CV Ingestion
              </button>
            </div>
          </form>
        </EditorialRevealItem>
      )}

      {/* Source Viewer Controls: View Switcher + Rotation + Page Navigation */}
      {(page || activeDoc.cv.original_file_url) && (
        <EditorialRevealItem className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface-elevated px-4 py-2.5 shadow-editorial">
          <div className="flex flex-wrap items-center gap-2">
            {activeDoc.cv.original_file_url && activeDoc.cv.file_ext === '.pdf' && (
              <div className="flex rounded-lg border border-border-subtle bg-surface p-0.5">
                <button
                  onClick={() => setSourceViewMode('pages')}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    sourceViewMode === 'pages'
                      ? 'bg-surface-elevated text-ink shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Page View
                </button>
                <button
                  onClick={() => setSourceViewMode('native_pdf')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    sourceViewMode === 'native_pdf'
                      ? 'bg-surface-elevated text-ink shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <FileText className="h-3 w-3" />
                  <span>Original PDF</span>
                </button>
              </div>
            )}

            {activeDoc.cv.original_file_url && (
              <a
                href={activeDoc.cv.original_file_url}
                download
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-canvas px-2.5 py-1 font-mono text-[11px] text-ink-muted hover:border-beacon-accent/50 hover:text-ink"
              >
                <Download className="h-3 w-3" />
                <span>Original ({activeDoc.cv.file_ext || 'file'})</span>
              </a>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {page && sourceViewMode === 'pages' && (
              <div className="flex items-center gap-1 rounded-lg border border-border-subtle bg-canvas px-1.5 py-0.5">
                <button
                  type="button"
                  onClick={() => rotatePage(-90)}
                  title="Rotate Left 90°"
                  className="rounded p-1 text-ink-muted hover:bg-surface hover:text-ink"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <span className="min-w-[34px] text-center font-mono text-[11px] text-ink-muted">
                  {currentRotation}°
                </span>
                <button
                  type="button"
                  onClick={() => rotatePage(90)}
                  title="Rotate Right 90°"
                  className="rounded p-1 text-ink-muted hover:bg-surface hover:text-ink"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
                {currentRotation !== 0 && (
                  <button
                    type="button"
                    onClick={resetPageRotation}
                    className="ml-0.5 rounded px-1.5 py-0.5 font-mono text-[10px] text-beacon-accent hover:bg-surface"
                  >
                    Reset
                  </button>
                )}
              </div>
            )}

            {activeDoc.cv.pages.length > 1 && sourceViewMode === 'pages' && (
              <div className="flex items-center gap-1 rounded-lg border border-border-subtle bg-surface p-0.5">
                <button
                  type="button"
                  disabled={activePageIdx === 0}
                  onClick={() => setActivePageIdx((i) => Math.max(0, i - 1))}
                  className="rounded p-1 text-ink-muted hover:bg-surface-elevated hover:text-ink disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <select
                  value={activePageIdx}
                  onChange={(e) => setActivePageIdx(Number(e.target.value))}
                  className="bg-transparent px-1 font-mono text-[11px] text-ink focus:outline-none"
                >
                  {activeDoc.cv.pages.map((p, idx) => (
                    <option key={p.page_num} value={idx}>
                      Page {p.page_num} / {activeDoc.cv.pages.length}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={activePageIdx === activeDoc.cv.pages.length - 1}
                  onClick={() =>
                    setActivePageIdx((i) =>
                      Math.min(activeDoc.cv.pages.length - 1, i + 1)
                    )
                  }
                  className="rounded p-1 text-ink-muted hover:bg-surface-elevated hover:text-ink disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </EditorialRevealItem>
      )}

      {/* CV Inspector Legend */}
      {page && sourceViewMode === 'pages' && cvInspectorOpen && page.regions.length > 0 && (
        <EditorialRevealItem className="flex flex-wrap items-center gap-3 px-1">
          <span className="font-mono text-[11px] text-ink-muted">Detected Regions:</span>
          {(['text', 'formula', 'diagram'] as const).map((type) => (
            <span
              key={type}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-elevated px-2.5 py-0.5 font-mono text-[11px] text-ink"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: REGION_STYLE[type].stroke }}
              />
              {REGION_STYLE[type].label}
            </span>
          ))}
        </EditorialRevealItem>
      )}

      {/* Native Original PDF Reader */}
      {sourceViewMode === 'native_pdf' && activeDoc.cv.original_file_url && (
        <EditorialRevealItem className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-elevated p-3 shadow-editorial">
          <object
            data={activeDoc.cv.original_file_url}
            type="application/pdf"
            className="h-[76vh] w-full rounded-xl border border-border-subtle bg-canvas"
          >
            <div className="p-8 text-center text-sm text-ink-muted">
              Inline PDF preview is not supported in this browser.{' '}
              <a
                href={activeDoc.cv.original_file_url}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-beacon-accent underline"
              >
                Open Original PDF
              </a>
            </div>
          </object>
        </EditorialRevealItem>
      )}

      {/* Scanned Note / Slide / Page Image + Rotation + SVG Bounding Box Overlay */}
      {page && sourceViewMode === 'pages' && (
        <EditorialRevealItem className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-elevated p-4 shadow-editorial">
          <div className="flex items-center justify-center overflow-auto rounded-xl border border-border-subtle bg-canvas p-3">
            <div
              className="relative mx-auto w-full max-w-3xl transition-transform duration-300 ease-out"
              style={{
                transform: `rotate(${currentRotation}deg)`,
                margin:
                  currentRotation === 90 || currentRotation === 270
                    ? '4.5rem auto'
                    : undefined,
              }}
            >
              <img
                src={page.image_url}
                alt={`${activeDoc.title} — Page ${page.page_num}`}
                className="block h-auto w-full select-none rounded-lg shadow-sm"
              />
              {cvInspectorOpen && page.regions.length > 0 && (
                <svg
                  viewBox={`0 0 ${page.width} ${page.height}`}
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  {page.regions.map((reg, idx) => {
                    const [x, y, w, h] = reg.bbox;
                    const style = REGION_STYLE[reg.type];
                    const confPct = `${Math.round(reg.confidence * 100)}%`;
                    return (
                      <g key={idx}>
                        <rect
                          x={x}
                          y={y}
                          width={w}
                          height={h}
                          rx={6}
                          fill={style.fill}
                          stroke={style.stroke}
                          strokeWidth={2}
                          strokeDasharray={reg.type === 'diagram' ? '6 4' : undefined}
                        />
                        <rect
                          x={x}
                          y={Math.max(0, y - 20)}
                          width={108}
                          height={20}
                          rx={4}
                          fill={style.badgeBg}
                        />
                        <text
                          x={x + 6}
                          y={Math.max(14, y - 6)}
                          fill="#FAF7F2"
                          fontSize="11"
                          fontFamily="JetBrains Mono, monospace"
                          fontWeight="500"
                        >
                          {style.label} {confPct}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              )}
            </div>
          </div>
        </EditorialRevealItem>
      )}

      {/* Extracted OCR Text (Highlightable + Persistent Inline Highlights) */}
      <EditorialRevealItem className="rounded-2xl border border-border-subtle bg-surface-elevated p-5 shadow-editorial">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Type className="h-4 w-4 text-beacon-accent" />
            <h4 className="font-serif text-base font-medium text-ink">
              Extracted OCR Transcript
            </h4>
          </div>
          <span className="font-mono text-[11px] text-ink-muted">
            Select text to highlight or add margin note
          </span>
        </div>
        <HighlighterLayer sourceModule="ingest" anchorId="ingest-raw-text">
          <div className="whitespace-pre-wrap rounded-xl border border-border-subtle bg-canvas p-4 font-sans text-sm leading-relaxed text-ink">
            <HighlightedText text={activeDoc.cv.raw_text} anchorId="ingest-raw-text" />
          </div>
        </HighlighterLayer>
      </EditorialRevealItem>
    </EditorialRevealGroup>
  );
};
