import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, MessageSquarePlus, X } from 'lucide-react';
import { useBeaconStore } from '../../store/useBeaconStore';
import { Highlight, HighlightColor } from '../../types/beacon';

interface HighlighterLayerProps {
  sourceModule: 'ingest' | 'summary' | 'preview';
  anchorId: string;
  children: React.ReactNode;
  className?: string;
}

const COLOR_OPTIONS: { id: HighlightColor; label: string; bg: string }[] = [
  { id: 'gold', label: 'Gold', bg: 'bg-[#F3D58D]' },
  { id: 'clay', label: 'Clay', bg: 'bg-[#E8B4A0]' },
  { id: 'sage', label: 'Sage', bg: 'bg-[#C5D4B8]' },
];

const MARK_CLASS: Record<HighlightColor, string> = {
  gold: 'bg-highlight-gold text-ink rounded px-0.5',
  clay: 'bg-highlight-clay text-ink rounded px-0.5',
  sage: 'bg-highlight-sage text-ink rounded px-0.5',
};

export const HighlightedText: React.FC<{
  text: string;
  anchorId: string;
}> = ({ text, anchorId }) => {
  const activeDocId = useBeaconStore((s) => s.activeDocId);
  const highlights = useBeaconStore((s) => s.highlights);
  const docHighlights = highlights.filter(
    (h) => h.doc_id === activeDocId && h.anchor_id === anchorId && h.text.length > 0
  );

  if (docHighlights.length === 0) {
    return <>{text}</>;
  }

  // Split text by matching highlight snippets (non-overlapping greedy pass)
  type Segment = { str: string; hl?: Highlight };
  let segments: Segment[] = [{ str: text }];

  docHighlights.forEach((hl) => {
    const next: Segment[] = [];
    segments.forEach((seg) => {
      if (seg.hl) {
        next.push(seg);
        return;
      }
      const idx = seg.str.indexOf(hl.text);
      if (idx === -1) {
        next.push(seg);
        return;
      }
      if (idx > 0) next.push({ str: seg.str.slice(0, idx) });
      next.push({ str: hl.text, hl });
      const after = seg.str.slice(idx + hl.text.length);
      if (after) next.push({ str: after });
    });
    segments = next;
  });

  return (
    <>
      {segments.map((seg, i) =>
        seg.hl ? (
          <mark
            key={`${seg.hl.id}-${i}`}
            title={seg.hl.note ? `Note: ${seg.hl.note}` : 'Saved highlight'}
            className={MARK_CLASS[seg.hl.color]}
          >
            {seg.str}
          </mark>
        ) : (
          <React.Fragment key={i}>{seg.str}</React.Fragment>
        )
      )}
    </>
  );
};

export const HighlighterLayer: React.FC<HighlighterLayerProps> = ({
  sourceModule,
  anchorId,
  children,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const addHighlight = useBeaconStore((s) => s.addHighlight);

  const [selectionState, setSelectionState] = useState<{
    text: string;
    x: number;
    y: number;
  } | null>(null);
  const [chosenColor, setChosenColor] = useState<HighlightColor>('gold');
  const [showNoteInput, setShowNoteInput] = useState(false);
  const [noteText, setNoteText] = useState('');

  useEffect(() => {
    const handleDocClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setSelectionState(null);
        setShowNoteInput(false);
      }
    };
    document.addEventListener('mousedown', handleDocClick);
    return () => document.removeEventListener('mousedown', handleDocClick);
  }, []);

  const handleMouseUp = () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) return;
    const text = sel.toString().trim();
    if (text.length < 4) return;

    const range = sel.getRangeAt(0);
    if (
      containerRef.current &&
      !containerRef.current.contains(range.commonAncestorContainer)
    ) {
      return;
    }

    const rect = range.getBoundingClientRect();
    const containerRect = containerRef.current?.getBoundingClientRect();
    if (!containerRect) return;

    setSelectionState({
      text,
      x: Math.min(
        Math.max(rect.left - containerRect.left + rect.width / 2, 110),
        containerRect.width - 110
      ),
      y: Math.max(rect.top - containerRect.top - 12, 8),
    });
    setShowNoteInput(false);
    setNoteText('');
  };

  const handleSave = (colorOverride?: HighlightColor) => {
    if (!selectionState) return;
    addHighlight({
      source_module: sourceModule,
      anchor_id: anchorId,
      text: selectionState.text,
      color: colorOverride || chosenColor,
      note: noteText,
    });
    window.getSelection()?.removeAllRanges();
    setSelectionState(null);
    setShowNoteInput(false);
    setNoteText('');
  };

  return (
    <div
      ref={containerRef}
      id={anchorId}
      onMouseUp={handleMouseUp}
      className={`relative ${className}`}
    >
      {children}

      <AnimatePresence>
        {selectionState && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            style={{
              left: selectionState.x,
              top: selectionState.y,
              transform: 'translate(-50%, -100%)',
            }}
            onMouseDown={(e) => e.stopPropagation()}
            className="absolute z-40 w-64 rounded-xl border border-border-subtle bg-surface-elevated p-2 shadow-dock"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    title={`Highlight ${c.label}`}
                    onClick={() => {
                      setChosenColor(c.id);
                      if (!showNoteInput) handleSave(c.id);
                    }}
                    className={`h-5 w-5 rounded-full border transition-transform hover:scale-110 ${c.bg} ${
                      chosenColor === c.id
                        ? 'border-ink ring-2 ring-ink/15'
                        : 'border-border-subtle'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowNoteInput((v) => !v)}
                  className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-ink-muted hover:bg-surface hover:text-ink"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  <span>Note</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectionState(null)}
                  className="rounded-md p-1 text-ink-muted hover:bg-surface hover:text-ink"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </div>

            {showNoteInput && (
              <div className="mt-2 flex items-center gap-1.5 border-t border-border-subtle pt-2">
                <input
                  type="text"
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Add margin note…"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSave();
                  }}
                  className="w-full rounded-md border border-border-subtle bg-canvas px-2 py-1 text-xs text-ink placeholder:text-ink-muted focus:border-beacon-accent focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleSave()}
                  className="rounded-md bg-beacon-accent p-1.5 text-surface-elevated hover:brightness-105"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
