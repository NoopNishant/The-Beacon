import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useBeaconStore } from '../../store/useBeaconStore';
import { ModuleId } from '../../types/beacon';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { ToolDock } from './ToolDock';
import { NoteIngestion } from '../modules/NoteIngestion';
import { Summarizer } from '../modules/Summarizer';
import { TopicExtractor } from '../modules/TopicExtractor';
import { Questionnaire } from '../modules/Questionnaire';
import { WebDiscovery } from '../modules/WebDiscovery';
import { MindMapCanvas } from '../modules/MindMapCanvas';
import { PreviewDrawer } from '../modules/PreviewDrawer';

const renderModule = (moduleId: ModuleId) => {
  switch (moduleId) {
    case 'ingest':
      return <NoteIngestion />;
    case 'summary':
      return <Summarizer />;
    case 'topics':
      return <TopicExtractor />;
    case 'quiz':
      return <Questionnaire />;
    case 'web':
      return <WebDiscovery />;
    case 'mindmap':
      return <MindMapCanvas />;
  }
};

export const WorkspaceShell: React.FC = () => {
  const {
    activeModule,
    secondaryModule,
    viewMode,
    documents,
    activeDocId,
    zoomedDiagramId,
    setZoomedDiagramId,
    scrollTarget,
  } = useBeaconStore();

  const activeDoc = documents.find((d) => d.id === activeDocId);
  const zoomedDiagram =
    zoomedDiagramId && activeDoc
      ? activeDoc.cv.diagrams.find((d) => d.id === zoomedDiagramId)
      : null;

  useEffect(() => {
    if (!scrollTarget) return;
    const timer = setTimeout(() => {
      const el = document.getElementById(scrollTarget.anchorId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [scrollTarget]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-canvas text-ink">
      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <TopBar />

        <main className="sketch-paper-bg relative flex-1 overflow-hidden">
          {viewMode === 'focused' ? (
            <div className="h-full overflow-y-auto px-4 py-6 lg:px-8">
              <div className={activeModule === 'mindmap' ? 'mx-auto max-w-6xl' : 'mx-auto max-w-4xl'}>
                {renderModule(activeModule)}
              </div>
            </div>
          ) : (
            <div className="grid h-full grid-cols-1 divide-y divide-border-subtle lg:grid-cols-2 lg:divide-x lg:divide-y-0">
              <div className="h-full overflow-y-auto px-4 py-5 lg:px-6">
                {renderModule(activeModule)}
              </div>
              <div className="h-full overflow-y-auto bg-surface/25 px-4 py-5 lg:px-6">
                {renderModule(
                  secondaryModule === activeModule
                    ? activeModule === 'summary'
                      ? 'quiz'
                      : 'summary'
                    : secondaryModule
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      <ToolDock />
      <PreviewDrawer />

      {/* Diagram Zoom Lightbox */}
      <AnimatePresence>
        {zoomedDiagram && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomedDiagramId(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 backdrop-blur-xs"
            style={{ backgroundColor: 'rgba(36, 30, 27, 0.28)' }}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-2xl border border-border-subtle bg-surface-elevated p-5 shadow-2xl"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="font-mono text-xs text-ink-muted">
                  Extracted Diagram · Page {zoomedDiagram.page_num}
                </span>
                <button
                  onClick={() => setZoomedDiagramId(null)}
                  className="rounded-lg p-1 text-ink-muted hover:bg-surface hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="rounded-xl border border-border-subtle bg-canvas p-4">
                <img
                  src={zoomedDiagram.url}
                  alt={zoomedDiagram.caption}
                  className="mx-auto max-h-[60vh] w-auto object-contain"
                />
              </div>
              <p className="mt-3 text-center font-serif text-sm italic text-ink">
                {zoomedDiagram.caption}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
