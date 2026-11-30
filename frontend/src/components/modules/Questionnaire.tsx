import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  RefreshCw,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import { useBeaconStore } from '../../store/useBeaconStore';
import { BeaconPulseLoader } from '../motion/BeaconPulseLoader';
import { EditorialRevealGroup, EditorialRevealItem } from '../motion/EditorialReveal';

export const Questionnaire: React.FC = () => {
  const {
    documents,
    activeDocId,
    selectedTopicId,
    setSelectedTopicId,
    quizAnswers,
    selectQuizAnswer,
    resetQuiz,
    loadingModule,
    moduleErrors,
    clearModuleError,
    runManualModule,
  } = useBeaconStore();

  const [tab, setTab] = useState<'mcqs' | 'short' | 'exam'>('mcqs');
  const [revealedShort, setRevealedShort] = useState<Record<number, boolean>>({});

  const activeDoc = documents.find((d) => d.id === activeDocId);
  if (!activeDoc) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-surface-elevated p-6 text-center text-sm text-ink-muted">
        Upload or paste a note in Source &amp; CV first to generate questions.
      </div>
    );
  }
  const questions = activeDoc.questions;
  const error = moduleErrors.quiz;

  if (loadingModule === 'quiz') {
    return (
      <div className="flex h-full items-center justify-center">
        <BeaconPulseLoader label="Generating MCQs & likely exam questions…" size="lg" />
      </div>
    );
  }

  if (!questions) {
    return (
      <div className="space-y-4">
        {error && (
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-beacon-accent/50 bg-highlight-clay/40 p-4 text-xs text-ink">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-beacon-accent" />
              <div>
                <p className="font-medium">Questionnaire Error</p>
                <p className="mt-0.5 text-ink-muted">{error}</p>
              </div>
            </div>
            <button onClick={() => clearModuleError('quiz')} className="p-1 text-ink-muted hover:text-ink">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-subtle bg-surface-elevated p-8 text-center">
          <p className="text-sm text-ink-muted">No questions generated yet for this note.</p>
          <button
            onClick={() => runManualModule('quiz')}
            className="inline-flex items-center gap-2 rounded-xl bg-beacon-accent px-4 py-2 text-xs font-semibold text-surface-elevated hover:brightness-105"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Generate Questions</span>
          </button>
        </div>
      </div>
    );
  }

  const docAnswers = quizAnswers[activeDoc.id] || {};
  const filteredMcqs = selectedTopicId
    ? questions.mcqs.filter((q) => q.topic_id === selectedTopicId)
    : questions.mcqs;
  const filteredShort = selectedTopicId
    ? questions.short_answer.filter((q) => q.topic_id === selectedTopicId)
    : questions.short_answer;
  const filteredExam = selectedTopicId
    ? questions.possible_exam_questions.filter((q) => q.topic_id === selectedTopicId)
    : questions.possible_exam_questions;

  const answeredCount = Object.keys(docAnswers).length;
  const correctCount = questions.mcqs.reduce((acc, q, idx) => {
    return docAnswers[idx] === q.correct_index ? acc + 1 : acc;
  }, 0);

  const selectedTopicName = activeDoc.topics.find((t) => t.id === selectedTopicId)?.name;

  return (
    <EditorialRevealGroup className="space-y-5 pb-24">
      {error && (
        <EditorialRevealItem className="flex items-start justify-between gap-3 rounded-2xl border border-beacon-accent/50 bg-highlight-clay/40 p-4 text-xs text-ink">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-beacon-accent" />
            <div>
              <p className="font-medium">Questionnaire Error</p>
              <p className="mt-0.5 text-ink-muted">{error}</p>
            </div>
          </div>
          <button onClick={() => clearModuleError('quiz')} className="p-1 text-ink-muted hover:text-ink">
            <X className="h-3.5 w-3.5" />
          </button>
        </EditorialRevealItem>
      )}
      {/* Header + Sub-tabs */}
      <EditorialRevealItem className="rounded-2xl border border-border-subtle bg-surface-elevated p-4 shadow-editorial">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-beacon-accent" />
            <h3 className="font-serif text-lg font-medium text-ink">
              Questionnaire & Possible Exam Questions
            </h3>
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
              {[
                { id: 'mcqs', label: `MCQs (${filteredMcqs.length})` },
                { id: 'short', label: `Short Answer (${filteredShort.length})` },
                { id: 'exam', label: `Exam Qs (${filteredExam.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id as 'mcqs' | 'short' | 'exam')}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                    tab === t.id
                      ? 'bg-surface-elevated text-ink shadow-sm'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Score Summary Bar for MCQs */}
        {tab === 'mcqs' && questions.mcqs.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
            <div className="flex items-center gap-3 font-mono text-xs text-ink-muted">
              <span>
                Answered:{' '}
                <strong className="text-ink">
                  {answeredCount}/{questions.mcqs.length}
                </strong>
              </span>
              <span>
                Score:{' '}
                <strong className="text-beacon-accent">
                  {correctCount}/{questions.mcqs.length}
                </strong>
              </span>
            </div>
            {answeredCount > 0 && (
              <button
                onClick={() => resetQuiz(activeDoc.id)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-[11px] text-ink-muted hover:bg-surface hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Quiz</span>
              </button>
            )}
          </div>
        )}
      </EditorialRevealItem>

      {/* MCQs */}
      {tab === 'mcqs' && (
        <div className="space-y-4">
          {filteredMcqs.map((mcq, idx) => {
            const globalIdx = questions.mcqs.indexOf(mcq);
            const chosen = docAnswers[globalIdx];
            const isAnswered = chosen !== undefined;

            return (
              <EditorialRevealItem
                key={globalIdx}
                className="rounded-2xl border border-border-subtle bg-surface-elevated p-5 shadow-editorial"
              >
                <div className="mb-3 flex items-start justify-between gap-3">
                  <p className="font-serif text-base font-medium leading-snug text-ink">
                    <span className="mr-2 font-mono text-xs text-beacon-accent">
                      Q{idx + 1}.
                    </span>
                    {mcq.question}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {mcq.options.map((opt, optIdx) => {
                    const isSelected = chosen === optIdx;
                    const isCorrect = optIdx === mcq.correct_index;

                    let style =
                      'border-border-subtle bg-canvas text-ink hover:border-beacon-accent/50';
                    if (isAnswered) {
                      if (isCorrect) {
                        style =
                          'border-[#6F8B5E] bg-highlight-sage text-ink font-medium';
                      } else if (isSelected && !isCorrect) {
                        style =
                          'border-beacon-accent bg-highlight-clay text-ink';
                      } else {
                        style = 'border-border-subtle bg-canvas/50 text-ink-muted';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        disabled={isAnswered}
                        onClick={() => selectQuizAnswer(activeDoc.id, globalIdx, optIdx)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all ${style}`}
                      >
                        <span>
                          <span className="mr-2 font-mono text-[11px] text-ink-muted">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          {opt}
                        </span>
                        {isAnswered && isCorrect && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4F6B40]" />
                        )}
                        {isAnswered && isSelected && !isCorrect && (
                          <XCircle className="h-4 w-4 shrink-0 text-beacon-accent" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <AnimatePresence>
                  {isAnswered && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-3 overflow-hidden"
                    >
                      <div className="rounded-xl border border-border-subtle bg-surface p-3 text-xs leading-relaxed text-ink">
                        <span className="mr-1.5 font-mono text-[11px] font-semibold uppercase text-beacon-accent">
                          Explanation:
                        </span>
                        {mcq.explanation}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </EditorialRevealItem>
            );
          })}
        </div>
      )}

      {/* Short Answer */}
      {tab === 'short' && (
        <div className="space-y-4">
          {filteredShort.map((item, idx) => {
            const isOpen = !!revealedShort[idx];
            return (
              <EditorialRevealItem
                key={idx}
                className="rounded-2xl border border-border-subtle bg-surface-elevated p-5 shadow-editorial"
              >
                <p className="font-serif text-base font-medium text-ink">
                  <span className="mr-2 font-mono text-xs text-beacon-accent">
                    SA{idx + 1}.
                  </span>
                  {item.question}
                </p>
                <button
                  onClick={() =>
                    setRevealedShort((s) => ({ ...s, [idx]: !s[idx] }))
                  }
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-canvas px-3 py-1.5 text-xs font-medium text-ink hover:border-beacon-accent/50"
                >
                  <span>{isOpen ? 'Hide Model Answer' : 'Reveal Model Answer'}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <p className="mt-3 rounded-xl border border-border-subtle bg-canvas p-3.5 text-sm leading-relaxed text-ink">
                        {item.model_answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </EditorialRevealItem>
            );
          })}
        </div>
      )}

      {/* Possible Exam Questions */}
      {tab === 'exam' && (
        <div className="space-y-4">
          {filteredExam.map((eq, idx) => (
            <EditorialRevealItem
              key={idx}
              className="rounded-2xl border border-border-subtle bg-surface-elevated p-5 shadow-editorial"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="flex-1 font-serif text-base font-medium text-ink">
                  {eq.question}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full border border-beacon-glow/60 bg-beacon-glow/20 px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink">
                  <Award className="h-3 w-3 text-beacon-accent" />
                  {eq.marks} Marks
                </span>
              </div>

              <div className="mt-4 rounded-xl border border-border-subtle bg-canvas p-3.5">
                <span className="font-mono text-[11px] uppercase tracking-wider text-ink-muted">
                  Key Points to Cover
                </span>
                <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-ink">
                  {eq.key_points_to_cover.map((pt, pIdx) => (
                    <li key={pIdx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-beacon-accent" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </EditorialRevealItem>
          ))}
        </div>
      )}
    </EditorialRevealGroup>
  );
};
