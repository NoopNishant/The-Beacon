import React, { useCallback, useEffect, useState } from 'react';
import {
  addEdge,
  Background,
  Connection,
  Controls,
  Edge,
  Handle,
  Node,
  NodeProps,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { AlertCircle, Network, RefreshCw, Trash2, X } from 'lucide-react';
import { useBeaconStore } from '../../store/useBeaconStore';
import { MindMapNodeData } from '../../types/beacon';
import { BeaconPulseLoader } from '../motion/BeaconPulseLoader';

type BeaconFlowNode = Node<{
  label: string;
  category: MindMapNodeData['category'];
  diagram_url?: string;
  details: string;
}>;

const CATEGORY_STYLE: Record<
  MindMapNodeData['category'],
  { bg: string; border: string; tag: string }
> = {
  root: {
    bg: 'bg-ink text-surface-elevated',
    border: 'border-ink',
    tag: 'ROOT',
  },
  topic: {
    bg: 'bg-surface-elevated text-ink',
    border: 'border-beacon-accent',
    tag: 'TOPIC',
  },
  subtopic: {
    bg: 'bg-canvas text-ink',
    border: 'border-border-subtle',
    tag: 'SUBTOPIC',
  },
  diagram: {
    bg: 'bg-surface text-ink',
    border: 'border-[#6F8B5E]',
    tag: 'DIAGRAM',
  },
  question: {
    bg: 'bg-surface-elevated text-ink',
    border: 'border-beacon-glow',
    tag: 'EXAM Q',
  },
};

const BeaconNode: React.FC<NodeProps<BeaconFlowNode>> = ({ data, selected }) => {
  const style = CATEGORY_STYLE[data.category];
  return (
    <div
      className={`min-w-[175px] max-w-[230px] rounded-xl border-2 px-3.5 py-2.5 shadow-editorial transition-shadow ${style.bg} ${style.border} ${
        selected ? 'ring-2 ring-beacon-accent/40' : ''
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!h-2.5 !w-2.5 !border-2 !border-surface-elevated !bg-beacon-accent"
      />
      <div className="mb-1 flex items-center justify-between gap-2">
        <span
          className={`font-mono text-[9px] tracking-wider ${
            data.category === 'root' ? 'text-beacon-glow' : 'text-ink-muted'
          }`}
        >
          {style.tag}
        </span>
      </div>
      <div className="font-serif text-sm font-medium leading-snug">{data.label}</div>
      {data.diagram_url && (
        <div className="mt-2 overflow-hidden rounded-lg border border-border-subtle bg-canvas p-1">
          <img
            src={data.diagram_url}
            alt={data.label}
            className="h-20 w-full object-contain"
          />
        </div>
      )}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!h-2.5 !w-2.5 !border-2 !border-surface-elevated !bg-beacon-accent"
      />
    </div>
  );
};

const nodeTypes = { beaconNode: BeaconNode };

function computeLayeredPositions(nodes: MindMapNodeData[]): Record<string, { x: number; y: number }> {
  const layers: Record<MindMapNodeData['category'], number> = {
    root: 0,
    topic: 1,
    subtopic: 2,
    diagram: 2,
    question: 2,
  };
  const grouped: Record<number, MindMapNodeData[]> = { 0: [], 1: [], 2: [] };
  nodes.forEach((n) => {
    const l = layers[n.category] ?? 1;
    grouped[l].push(n);
  });

  const pos: Record<string, { x: number; y: number }> = {};
  Object.entries(grouped).forEach(([layerStr, list]) => {
    const layer = Number(layerStr);
    const spacingX = 270;
    const totalW = (list.length - 1) * spacingX;
    list.forEach((n, idx) => {
      pos[n.id] = {
        x: 420 - totalW / 2 + idx * spacingX,
        y: 60 + layer * 185,
      };
    });
  });
  return pos;
}

export const MindMapCanvas: React.FC = () => {
  const {
    documents,
    activeDocId,
    loadingModule,
    moduleErrors,
    clearModuleError,
    runManualModule,
  } = useBeaconStore();
  const activeDoc = documents.find((d) => d.id === activeDocId);
  const mindMap = activeDoc?.mindMap || null;
  const error = moduleErrors.mindmap;

  const [nodes, setNodes, onNodesChange] = useNodesState<BeaconFlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [selectedNode, setSelectedNode] = useState<BeaconFlowNode | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  useEffect(() => {
    if (!mindMap) return;
    const positions = computeLayeredPositions(mindMap.nodes);
    setNodes(
      mindMap.nodes.map((n) => ({
        id: n.id,
        type: 'beaconNode',
        position: positions[n.id] || { x: 200, y: 200 },
        data: {
          label: n.label,
          category: n.category,
          diagram_url: n.diagram_url,
          details: n.details,
        },
      }))
    );
    setEdges(
      mindMap.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        label: e.label,
        animated: false,
        style: { stroke: '#C47347', strokeWidth: 1.75 },
        labelStyle: { fill: '#6B6056', fontSize: 11, fontFamily: 'JetBrains Mono' },
        labelBgStyle: { fill: '#FAF7F2', fillOpacity: 0.9 },
      }))
    );
    setSelectedNode(null);
    setSelectedEdgeId(null);
  }, [activeDoc?.id, mindMap, setNodes, setEdges]);

  const onConnect = useCallback(
    (params: Connection) =>
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            style: { stroke: '#C47347', strokeWidth: 1.75 },
            label: 'links to',
            labelStyle: { fill: '#6B6056', fontSize: 11, fontFamily: 'JetBrains Mono' },
            labelBgStyle: { fill: '#FAF7F2', fillOpacity: 0.9 },
          },
          eds
        )
      ),
    [setEdges]
  );

  if (loadingModule === 'mindmap') {
    return (
      <div className="flex h-full items-center justify-center">
        <BeaconPulseLoader label="Mapping concepts, diagrams & exam questions…" size="lg" />
      </div>
    );
  }

  if (!activeDoc) {
    return (
      <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-border-subtle bg-surface-elevated p-6 text-center text-sm text-ink-muted">
        Upload or paste a note in Source &amp; CV first to build a Mind Map.
      </div>
    );
  }

  if (!mindMap) {
    return (
      <div className="space-y-4">
        {error && (
          <div className="flex items-start justify-between gap-3 rounded-2xl border border-beacon-accent/50 bg-highlight-clay/40 p-4 text-xs text-ink">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-beacon-accent" />
              <div>
                <p className="font-medium">Mind Map Error</p>
                <p className="mt-0.5 text-ink-muted">{error}</p>
              </div>
            </div>
            <button onClick={() => clearModuleError('mindmap')} className="p-1 text-ink-muted hover:text-ink">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border-subtle bg-surface-elevated p-10 text-center">
          <p className="text-sm text-ink-muted">No Mind Map generated yet for this note.</p>
          <button
            onClick={() => runManualModule('mindmap')}
            className="inline-flex items-center gap-2 rounded-xl bg-beacon-accent px-4 py-2 text-xs font-semibold text-surface-elevated hover:brightness-105"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Build Mind Map</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-[calc(100vh-12rem)] min-h-[480px] w-full overflow-hidden rounded-2xl border border-border-subtle bg-surface-elevated shadow-editorial">
      {/* Top Floating Helper Bar */}
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex flex-wrap items-center gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-elevated/95 px-3 py-1.5 shadow-sm backdrop-blur-sm">
          <Network className="h-3.5 w-3.5 text-beacon-accent" />
          <span className="font-mono text-[11px] text-ink">
            Drag nodes · Connect handles to add edge · Click node to inspect
          </span>
        </div>

        {selectedEdgeId && (
          <button
            onClick={() => {
              setEdges((eds) => eds.filter((e) => e.id !== selectedEdgeId));
              setSelectedEdgeId(null);
            }}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-xl border border-beacon-accent bg-beacon-accent px-3 py-1.5 text-xs font-medium text-surface-elevated shadow-sm"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Selected Edge</span>
          </button>
        )}
      </div>

      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onNodeClick={(_, node) => {
          setSelectedNode(node);
          setSelectedEdgeId(null);
        }}
        onEdgeClick={(_, edge) => {
          setSelectedEdgeId(edge.id);
          setSelectedNode(null);
        }}
        onPaneClick={() => {
          setSelectedNode(null);
          setSelectedEdgeId(null);
        }}
        fitView
        fitViewOptions={{ padding: 0.2 }}
      >
        <Background color="#DDD3C2" gap={20} size={1.2} />
        <Controls />
      </ReactFlow>

      {/* Node Inspector Panel */}
      {selectedNode && (
        <div className="absolute bottom-4 right-4 z-20 w-72 rounded-2xl border border-border-subtle bg-surface-elevated p-4 shadow-dock">
          <div className="flex items-start justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-beacon-accent">
              {selectedNode.data.category} Node
            </span>
            <button
              onClick={() => setSelectedNode(null)}
              className="rounded p-0.5 text-ink-muted hover:bg-surface hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <h4 className="mt-1 font-serif text-base font-medium text-ink">
            {selectedNode.data.label}
          </h4>
          {selectedNode.data.diagram_url && (
            <img
              src={selectedNode.data.diagram_url}
              alt={selectedNode.data.label}
              className="mt-2.5 max-h-32 w-full rounded-lg border border-border-subtle bg-canvas object-contain p-1"
            />
          )}
          <p className="mt-2 text-xs leading-relaxed text-ink-muted">
            {selectedNode.data.details}
          </p>
        </div>
      )}
    </div>
  );
};
