import React from 'react';
import { ExternalLink, Globe, ShieldAlert, X } from 'lucide-react';
import { useBeaconStore } from '../../store/useBeaconStore';
import { DrawerMotion } from '../motion/DrawerMotion';
import { BeaconPulseLoader } from '../motion/BeaconPulseLoader';
import { HighlightedText, HighlighterLayer } from './HighlighterLayer';

function renderMarkdownBlocks(md: string) {
  const lines = md.split('\n');
  return lines.map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-3" />;
    if (trimmed === '---') {
      return <hr key={i} className="my-4 border-border-subtle" />;
    }
    if (trimmed.startsWith('### ')) {
      return (
        <h3 key={i} className="mt-4 mb-2 font-serif text-xl font-medium text-ink">
          {trimmed.slice(4)}
        </h3>
      );
    }
    if (trimmed.startsWith('- ')) {
      return (
        <li key={i} className="ml-4 flex items-start gap-2 text-sm leading-relaxed text-ink">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-beacon-accent" />
          <span>
            <HighlightedText text={trimmed.slice(2)} anchorId="preview-markdown" />
          </span>
        </li>
      );
    }
    return (
      <p key={i} className="text-sm leading-relaxed text-ink">
        <HighlightedText text={trimmed} anchorId="preview-markdown" />
      </p>
    );
  });
}

export const PreviewDrawer: React.FC = () => {
  const { previewOpen, previewLoading, previewData, closePreview } = useBeaconStore();

  return (
    <DrawerMotion open={previewOpen} onClose={closePreview}>
      {previewData && (
        <>
          {/* Drawer Header */}
          <div className="flex items-start justify-between gap-4 border-b border-border-subtle bg-surface px-6 py-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 font-mono text-[11px] text-ink-muted">
                <Globe className="h-3.5 w-3.5 text-beacon-accent" />
                <span>{previewData.site_name || 'Readability Reader'}</span>
                {previewData.author && (
                  <>
                    <span>·</span>
                    <span className="truncate">{previewData.author}</span>
                  </>
                )}
              </div>
              <h2 className="mt-1 font-serif text-xl font-medium leading-snug text-ink">
                {previewData.title}
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <a
                href={previewData.original_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-surface-elevated px-2.5 py-1.5 text-xs font-medium text-ink hover:border-beacon-accent/50"
              >
                <span>Source</span>
                <ExternalLink className="h-3 w-3" />
              </a>
              <button
                onClick={closePreview}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-canvas hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Drawer Body (Zero-Iframe) */}
          <div className="flex-1 overflow-y-auto px-6 py-6">
            {previewLoading ? (
              <div className="flex h-full items-center justify-center">
                <BeaconPulseLoader label="Extracting clean editorial preview…" size="lg" />
              </div>
            ) : previewData.fetch_status === 'blocked' ? (
              <div className="mx-auto mt-10 max-w-md rounded-2xl border border-border-subtle bg-surface p-6 text-center shadow-editorial">
                <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-beacon-glow/20 text-beacon-accent">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <h3 className="font-serif text-lg font-medium text-ink">
                  Source Blocked Automated Reader
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-ink-muted">
                  This publisher restricts server-side readability extraction (paywall or anti-bot header). You can open the original page directly in a new tab.
                </p>
                <a
                  href={previewData.original_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-beacon-accent px-4 py-2 text-xs font-semibold text-surface-elevated hover:brightness-105"
                >
                  <span>Open Original Source</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : (
              <div className="mx-auto max-w-xl">
                <div className="mb-4 rounded-xl border border-border-subtle bg-canvas px-3 py-2 font-mono text-[11px] text-ink-muted">
                  Zero-Iframe Editorial Mode · Select any text below to highlight & save to Vault
                </div>
                <HighlighterLayer sourceModule="preview" anchorId="preview-markdown">
                  <article className="space-y-2 rounded-2xl border border-border-subtle bg-canvas p-6">
                    {renderMarkdownBlocks(previewData.markdown_content)}
                  </article>
                </HighlighterLayer>
              </div>
            )}
          </div>
        </>
      )}
    </DrawerMotion>
  );
};
