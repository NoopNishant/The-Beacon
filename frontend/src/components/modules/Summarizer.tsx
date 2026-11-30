import React from 'react';
import { AlertCircle, BookOpenText, CheckCircle2, RefreshCw, Sparkles, X, ZoomIn } from 'lucide-react';
import { useBeaconStore } from '../../store/useBeaconStore';
import { BeaconPulseLoader } from '../motion/BeaconPulseLoader';
import { EditorialRevealGroup, EditorialRevealItem } from '../motion/EditorialReveal';
import { HighlightedText, HighlighterLayer } from './HighlighterLayer';

export const Summarizer: React.FC = () => {
  const {
    documents,
    activeDocId,
    loadingModule,
    moduleErrors,
    clearModuleError,
    runManualModule,
    setZoomedDiagramId,
  } = useBeaconStore();
  const activeDoc = documents.find((d) => d.id === activeDocId);
  if (!activeDoc) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-surface-elevated p-6 text-center text-sm text-ink-muted">
        Upload or paste a note in Source &amp; CV first to generate a summary.
      </div>
    );
  }
  const summary = activeDoc.summary;
  const error = moduleErrors.summary;

  if (loadingModule === 'summary') {
    return (
      <div className="flex h-full items-center justify-center">
        <BeaconPulseLoader label="Synthesizing structured summary & linking diagrams…" size="lg" />
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="space-y-4">
        {error && (
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-beacon-accent/50 bg-highlight-clay/40 p-4 text-xs text-ink">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-beacon-accent" />
              <div>
                <p className="font-medium">Summarizer Error</p>
                <p className="mt-0.5 text-ink-muted">{error}</p>
              </div>
            </div>
            <button onClick={() => clearModuleError('summary')} className="p-1 text-ink-muted hover:text-ink">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-subtle bg-surface-elevated p-8 text-center">
          <p className="text-sm text-ink-muted">No summary generated yet for this note.</p>
          <button
            onClick={() => runManualModule('summary')}
            className="inline-flex items-center gap-2 rounded-xl bg-beacon-accent px-4 py-2 text-xs font-semibold text-surface-elevated hover:brightness-105"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Generate Summary</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <EditorialRevealGroup className="space-y-5 pb-24">
      {error && (
        <EditorialRevealItem className="flex items-start justify-between gap-3 rounded-2xl border border-beacon-accent/50 bg-highlight-clay/40 p-4 text-xs text-ink">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-beacon-accent" />
            <div>
              <p className="font-medium">Summarizer Error</p>
              <p className="mt-0.5 text-ink-muted">{error}</p>
            </div>
          </div>
          <button onClick={() => clearModuleError('summary')} className="p-1 text-ink-muted hover:text-ink">
            <X className="h-3.5 w-3.5" />
          </button>
        </EditorialRevealItem>
      )}
      {/* TL;DR Pull-Quote */}
      <EditorialRevealItem className="rounded-2xl border border-border-subtle bg-surface-elevated p-6 shadow-editorial">
        <div className="mb-2 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-beacon-accent">
            <BookOpenText className="h-3.5 w-3.5" />
            Executive TL;DR
          </span>
          <span className="font-mono text-[11px] text-ink-muted">
            Select any text to highlight
          </span>
        </div>
        <HighlighterLayer sourceModule="summary" anchorId="summary-tldr">
          <blockquote className="border-l-2 border-beacon-accent pl-4 font-serif text-lg italic leading-relaxed text-ink">
            <HighlightedText text={summary.tldr} anchorId="summary-tldr" />
          </blockquote>
        </HighlighterLayer>
      </EditorialRevealItem>

      {/* Structured Sections with Inline Cropped CV Diagrams */}
      {summary.sections.map((section, idx) => {
        const diagram = section.related_diagram_id
          ? activeDoc.cv.diagrams.find((d) => d.id === section.related_diagram_id)
          : null;

        return (
          <EditorialRevealItem
            key={idx}
            className="rounded-2xl border border-border-subtle bg-surface-elevated p-6 shadow-editorial"
          >
            <h3 className="font-serif text-xl font-medium text-ink">
              {section.heading}
            </h3>
            <HighlighterLayer
              sourceModule="summary"
              anchorId={`summary-sec-${idx + 1}`}
              className="mt-3"
            >
              <ul className="space-y-2.5 text-sm leading-relaxed text-ink">
                {section.bullets.map((bullet, bIdx) => (
                  <li key={bIdx} className="flex items-start gap-2.5">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-beacon-accent" />
                    <span>
                      <HighlightedText
                        text={bullet}
                        anchorId={`summary-sec-${idx + 1}`}
                      />
                    </span>
                  </li>
                ))}
              </ul>
            </HighlighterLayer>

            {diagram && (
              <div className="mt-5 overflow-hidden rounded-xl border border-border-subtle bg-canvas p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                    Linked CV Figure · Page {diagram.page_num}
                  </span>
                  <button
                    onClick={() => setZoomedDiagramId(diagram.id)}
                    className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] text-beacon-accent hover:bg-surface"
                  >
                    <ZoomIn className="h-3 w-3" />
                    <span>Inspect</span>
                  </button>
                </div>
                <img
                  src={diagram.url}
                  alt={diagram.caption}
                  className="mx-auto max-h-56 w-auto rounded-lg object-contain"
                />
                <p className="mt-2 text-center font-serif text-xs italic text-ink-muted">
                  {diagram.caption}
                </p>
              </div>
            )}
          </EditorialRevealItem>
        );
      })}

      {/* Key Takeaways */}
      <EditorialRevealItem className="rounded-2xl border border-beacon-glow/40 bg-surface p-6 shadow-editorial">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-beacon-accent" />
          <h4 className="font-serif text-lg font-medium text-ink">
            Key Exam Takeaways
          </h4>
        </div>
        <div className="space-y-2">
          {summary.key_takeaways.map((item, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-xl border border-border-subtle bg-surface-elevated p-3 text-sm text-ink"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-beacon-accent" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </EditorialRevealItem>
    </EditorialRevealGroup>
  );
};
