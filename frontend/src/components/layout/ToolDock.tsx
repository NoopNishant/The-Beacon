import React from 'react';
import { motion } from 'framer-motion';
import {
  BookOpenText,
  FileScan,
  Globe2,
  HelpCircle,
  Network,
  RefreshCw,
  Sparkles,
  Tags,
} from 'lucide-react';
import { useBeaconStore } from '../../store/useBeaconStore';
import { ModuleId } from '../../types/beacon';

const DOCK_ITEMS: { id: ModuleId; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'ingest', label: 'Source & CV', icon: FileScan },
  { id: 'summary', label: 'Summary', icon: BookOpenText },
  { id: 'topics', label: 'Topics', icon: Tags },
  { id: 'quiz', label: 'Quiz & Possible Qs', icon: HelpCircle },
  { id: 'web', label: 'PYQs & Web', icon: Globe2 },
  { id: 'mindmap', label: 'Mind Map', icon: Network },
];

export const ToolDock: React.FC = () => {
  const {
    activeModule,
    setActiveModule,
    runManualModule,
    runAutoIlluminate,
    autoModeRunning,
    loadingModule,
  } = useBeaconStore();

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4">
      <div className="pointer-events-auto flex max-w-full items-center gap-1.5 overflow-x-auto rounded-2xl border border-border-subtle bg-surface/95 p-1.5 shadow-dock backdrop-blur-md">
        <div className="flex items-center gap-1">
          {DOCK_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeModule === item.id;
            const isLoading = loadingModule === item.id;
            return (
              <div key={item.id} className="relative flex items-center">
                <button
                  onClick={() => setActiveModule(item.id)}
                  className={`relative z-10 flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                    isActive ? 'text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeToolPill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 -z-10 rounded-xl border border-border-subtle bg-surface-elevated shadow-sm"
                    />
                  )}
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      isActive ? 'text-beacon-accent' : 'text-ink-muted'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
                {isActive && (
                  <button
                    onClick={() => runManualModule(item.id)}
                    title={`Manual Mode: Run ${item.label}`}
                    className="ml-0.5 rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-canvas hover:text-beacon-accent"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${isLoading ? 'animate-spin text-beacon-accent' : ''}`}
                    />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="mx-1 h-6 w-px shrink-0 bg-border-subtle" />

        {/* Auto Mode ("Illuminate All") */}
        <button
          onClick={runAutoIlluminate}
          disabled={autoModeRunning}
          className="relative flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-beacon-accent to-beacon-glow px-4 py-2 text-xs font-semibold text-surface-elevated shadow-sm transition-all hover:brightness-105 active:scale-[0.98] disabled:opacity-75"
        >
          <Sparkles className={`h-3.5 w-3.5 ${autoModeRunning ? 'animate-pulse' : ''}`} />
          <span>{autoModeRunning ? 'Illuminating…' : 'Illuminate All'}</span>
        </button>
      </div>
    </div>
  );
};
