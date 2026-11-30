import React, { useState } from 'react';
import { AlertCircle, BookOpen, ExternalLink, FileText, Globe2, RefreshCw, X } from 'lucide-react';
import { useBeaconStore } from '../../store/useBeaconStore';
import { BeaconPulseLoader } from '../motion/BeaconPulseLoader';
import { EditorialRevealGroup, EditorialRevealItem } from '../motion/EditorialReveal';

export const WebDiscovery: React.FC = () => {
  const {
    documents,
    activeDocId,
    selectedTopicId,
    setSelectedTopicId,
    openPreviewForUrl,
    loadingModule,
    moduleErrors,
    clearModuleError,
    runManualModule,
  } = useBeaconStore();

  const [tab, setTab] = useState<'pyq' | 'notes'>('pyq');
  const activeDoc = documents.find((d) => d.id === activeDocId);
  if (!activeDoc) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-surface-elevated p-6 text-center text-sm text-ink-muted">
        Upload or paste a note in Source &amp; CV first to discover PYQs &amp; related notes.
      </div>
    );
  }
  const error = moduleErrors.web;

  if (loadingModule === 'web') {
    return (
      <div className="flex h-full items-center justify-center">
        <BeaconPulseLoader label="Searching PYQs & related study notes…" size="lg" />
      </div>
    );
  }

  const selectedTopicName = activeDoc.topics.find((t) => t.id === selectedTopicId)?.name;
  const rawList = tab === 'pyq' ? activeDoc.pyqResults : activeDoc.notesResults;
  const results = selectedTopicName
    ? rawList.filter((r) => r.matched_topic === selectedTopicName)
    : rawList;

  return (
    <EditorialRevealGroup className="space-y-5 pb-24">
      {error && (
        <EditorialRevealItem className="flex items-start justify-between gap-3 rounded-2xl border border-beacon-accent/50 bg-highlight-clay/40 p-4 text-xs text-ink">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-beacon-accent" />
            <div>
              <p className="font-medium">Web Discovery Error</p>
              <p className="mt-0.5 text-ink-muted">{error}</p>
            </div>
          </div>
          <button onClick={() => clearModuleError('web')} className="p-1 text-ink-muted hover:text-ink">
            <X className="h-3.5 w-3.5" />
          </button>
        </EditorialRevealItem>
      )}
      <EditorialRevealItem className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface-elevated p-4 shadow-editorial">
        <div>
          <div className="flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-beacon-accent" />
            <h3 className="font-serif text-lg font-medium text-ink">
              Web Discovery — PYQs & Related Notes
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            Click any result for an instant zero-iframe editorial preview inside your workspace.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedTopicName && (
            <button
              onClick={() => setSelectedTopicId(null)}
              className="rounded-full border border-beacon-accent/40 bg-beacon-accent/10 px-2.5 py-0.5 font-mono text-[11px] text-beacon-accent"
            >
              Topic: {selectedTopicName} ×
            </button>
          )}
          <div className="flex rounded-xl border border-border-subtle bg-surface p-0.5">
            <button
              onClick={() => setTab('pyq')}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                tab === 'pyq'
                  ? 'bg-surface-elevated text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              PYQs ({activeDoc.pyqResults.length})
            </button>
            <button
              onClick={() => setTab('notes')}
              className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                tab === 'notes'
                  ? 'bg-surface-elevated text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              Related Notes ({activeDoc.notesResults.length})
            </button>
          </div>
        </div>
      </EditorialRevealItem>

      <div className="space-y-3">
        {results.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-subtle bg-surface-elevated p-8 text-center text-sm text-ink-muted">
            {selectedTopicName ? (
              <>
                <span>No {tab === 'pyq' ? 'PYQ' : 'notes'} matches for this topic filter.</span>
                <button
                  onClick={() => setSelectedTopicId(null)}
                  className="font-medium text-beacon-accent underline"
                >
                  Show all results
                </button>
              </>
            ) : (
              <>
                <span>No {tab === 'pyq' ? 'PYQ' : 'related notes'} discovered yet for this note.</span>
                <button
                  onClick={() => runManualModule('web')}
                  className="inline-flex items-center gap-2 rounded-xl bg-beacon-accent px-4 py-2 text-xs font-semibold text-surface-elevated hover:brightness-105"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Search PYQs & Notes</span>
                </button>
              </>
            )}
          </div>
        ) : (
          results.map((item, idx) => (
            <EditorialRevealItem
              key={idx}
              className="group rounded-2xl border border-border-subtle bg-surface-elevated p-5 shadow-editorial transition-all hover:border-beacon-accent/50"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[10px] uppercase text-ink-muted">
                      {item.source_domain}
                    </span>
                    <span className="rounded-full border border-beacon-glow/50 bg-beacon-glow/15 px-2 py-0.5 font-mono text-[10px] text-ink">
                      {item.matched_topic}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-ink-muted">
                      <FileText className="h-3 w-3" />
                      {item.type}
                    </span>
                  </div>

                  <h4 className="font-serif text-lg font-medium text-ink group-hover:text-beacon-accent">
                    {item.title}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                    {item.snippet}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={() => openPreviewForUrl(item.url, item.title)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-beacon-accent px-3.5 py-2 text-xs font-medium text-surface-elevated transition-all hover:brightness-105"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Reader Preview</span>
                  </button>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    title="Open external URL"
                    className="rounded-xl border border-border-subtle bg-canvas p-2 text-ink-muted transition-colors hover:text-ink"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </EditorialRevealItem>
          ))
        )}
      </div>
    </EditorialRevealGroup>
  );
};
