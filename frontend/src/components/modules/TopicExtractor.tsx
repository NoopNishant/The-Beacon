import React from 'react';
import { AlertCircle, Flame, Globe2, HelpCircle, RefreshCw, Tags, X } from 'lucide-react';
import { useBeaconStore } from '../../store/useBeaconStore';
import { BeaconPulseLoader } from '../motion/BeaconPulseLoader';
import { EditorialRevealGroup, EditorialRevealItem } from '../motion/EditorialReveal';

const PYQ_BADGE: Record<'high' | 'medium' | 'low', string> = {
  high: 'border-beacon-glow/60 bg-beacon-glow/20 text-ink',
  medium: 'border-beacon-accent/40 bg-beacon-accent/10 text-beacon-accent',
  low: 'border-border-subtle bg-canvas text-ink-muted',
};

export const TopicExtractor: React.FC = () => {
  const {
    documents,
    activeDocId,
    selectedTopicId,
    setSelectedTopicId,
    setActiveModule,
    loadingModule,
    moduleErrors,
    clearModuleError,
    runManualModule,
  } = useBeaconStore();

  const activeDoc = documents.find((d) => d.id === activeDocId);
  if (!activeDoc) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-surface-elevated p-6 text-center text-sm text-ink-muted">
        Upload or paste a note in Source &amp; CV first to extract topics.
      </div>
    );
  }
  const sortedTopics = [...activeDoc.topics].sort(
    (a, b) => b.importance_score - a.importance_score
  );
  const error = moduleErrors.topics;

  if (loadingModule === 'topics') {
    return (
      <div className="flex h-full items-center justify-center">
        <BeaconPulseLoader label="Ranking core topics & PYQ weightage…" size="lg" />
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
              <p className="font-medium">Topic Extractor Error</p>
              <p className="mt-0.5 text-ink-muted">{error}</p>
            </div>
          </div>
          <button onClick={() => clearModuleError('topics')} className="p-1 text-ink-muted hover:text-ink">
            <X className="h-3.5 w-3.5" />
          </button>
        </EditorialRevealItem>
      )}
      {sortedTopics.length === 0 && (
        <EditorialRevealItem className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-subtle bg-surface-elevated p-8 text-center">
          <p className="text-sm text-ink-muted">No topics extracted yet for this note.</p>
          <button
            onClick={() => runManualModule('topics')}
            className="inline-flex items-center gap-2 rounded-xl bg-beacon-accent px-4 py-2 text-xs font-semibold text-surface-elevated hover:brightness-105"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Extract Topics</span>
          </button>
        </EditorialRevealItem>
      )}
      <EditorialRevealItem className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface-elevated p-5 shadow-editorial">
        <div>
          <div className="flex items-center gap-2">
            <Tags className="h-4 w-4 text-beacon-accent" />
            <h3 className="font-serif text-lg font-medium text-ink">
              Important Topics & PYQ Weightage
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            Click any topic chip to filter Questions and Web PYQs across the workspace.
          </p>
        </div>

        {selectedTopicId && (
          <button
            onClick={() => setSelectedTopicId(null)}
            className="rounded-xl border border-border-subtle bg-canvas px-3 py-1.5 font-mono text-[11px] text-ink-muted hover:text-ink"
          >
            Clear Filter
          </button>
        )}
      </EditorialRevealItem>

      {/* Clickable Filter Chips Bar */}
      <EditorialRevealItem className="flex flex-wrap gap-2">
        {sortedTopics.map((topic) => {
          const isSelected = selectedTopicId === topic.id;
          return (
            <button
              key={topic.id}
              onClick={() => setSelectedTopicId(topic.id)}
              className={`flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                isSelected
                  ? 'border-beacon-accent bg-beacon-accent text-surface-elevated shadow-sm'
                  : 'border-border-subtle bg-surface-elevated text-ink hover:border-beacon-accent/50'
              }`}
            >
              <span>{topic.name}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                  isSelected
                    ? 'bg-surface-elevated/20 text-surface-elevated'
                    : 'bg-surface text-ink-muted'
                }`}
              >
                {topic.importance_score}/10
              </span>
            </button>
          );
        })}
      </EditorialRevealItem>

      {/* Detailed Topic Cards */}
      <div className="grid grid-cols-1 gap-3.5">
        {sortedTopics.map((topic) => {
          const isSelected = selectedTopicId === topic.id;
          return (
            <EditorialRevealItem
              key={topic.id}
              className={`rounded-2xl border p-5 transition-all shadow-editorial ${
                isSelected
                  ? 'border-beacon-accent bg-surface-elevated ring-1 ring-beacon-accent/30'
                  : 'border-border-subtle bg-surface-elevated'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="font-serif text-lg font-medium text-ink">
                    {topic.name}
                  </h4>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    {topic.summary}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase ${PYQ_BADGE[topic.pyq_match_level]}`}
                  >
                    <Flame className="h-3 w-3" />
                    {topic.pyq_match_level} PYQ
                  </span>
                  <span className="rounded-lg border border-border-subtle bg-canvas px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink">
                    Score {topic.importance_score}/10
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border-subtle pt-3">
                <button
                  onClick={() => {
                    if (selectedTopicId !== topic.id) setSelectedTopicId(topic.id);
                    setActiveModule('quiz');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-canvas px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-beacon-accent/50"
                >
                  <HelpCircle className="h-3.5 w-3.5 text-beacon-accent" />
                  <span>Practice Questions</span>
                </button>
                <button
                  onClick={() => {
                    if (selectedTopicId !== topic.id) setSelectedTopicId(topic.id);
                    setActiveModule('web');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-canvas px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-beacon-accent/50"
                >
                  <Globe2 className="h-3.5 w-3.5 text-beacon-accent" />
                  <span>View Related PYQs</span>
                </button>
              </div>
            </EditorialRevealItem>
          );
        })}
      </div>
    </EditorialRevealGroup>
  );
};
