import { useCallback, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  type Connection,
  type EdgeChange,
  type NodeChange,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { LayoutGrid, Plus, Undo2, Power, Search } from 'lucide-react';
import { DECK_META, NODE_CATALOG } from '../engine/catalog';
import type { BotFlowEdge, BotFlowNode, DeckCategory } from '../engine/schema';
import { useAppStore } from '../store/useAppStore';
import { soundFX } from '../utils/sound';
import { GameCardNode } from './GameCardNode';
import { NodeInspector } from './NodeInspector';

const nodeTypes: NodeTypes = {
  gameCard: GameCardNode,
};

const DECK_ORDER: DeckCategory[] = ['trigger', 'logic', 'memory', 'action', 'ai'];

export function CanvasView() {
  const flows = useAppStore((s) => s.blueprint.flows);
  const activeFlowId = useAppStore((s) => s.activeFlowId);
  const setActiveFlowId = useAppStore((s) => s.setActiveFlowId);
  const createNewFlow = useAppStore((s) => s.createNewFlow);
  const toggleFlowEnabled = useAppStore((s) => s.toggleFlowEnabled);
  const updateFlowGraph = useAppStore((s) => s.updateFlowGraph);
  const addNodeToActiveFlow = useAppStore((s) => s.addNodeToActiveFlow);
  const selectedNodeId = useAppStore((s) => s.selectedNodeId);
  const setSelectedNodeId = useAppStore((s) => s.setSelectedNodeId);
  const autoLayoutActiveFlow = useAppStore((s) => s.autoLayoutActiveFlow);
  const undo = useAppStore((s) => s.undo);
  const undoCount = useAppStore((s) => s.undoStack.length);
  const pulsingEdgeIds = useAppStore((s) => s.pulsingEdgeIds);

  const [newFlowPrompt, setNewFlowPrompt] = useState(false);
  const [newFlowName, setNewFlowName] = useState('');
  const [cardSearch, setCardSearch] = useState('');

  const activeFlow = useMemo(
    () => flows.find((f) => f.id === activeFlowId) ?? flows[0],
    [flows, activeFlowId]
  );

  const selectedNode = useMemo(
    () => activeFlow?.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [activeFlow, selectedNodeId]
  );

  const styledEdges = useMemo(
    () =>
      (activeFlow?.edges ?? []).map((e) => ({
        ...e,
        animated: pulsingEdgeIds.includes(e.id),
        className: pulsingEdgeIds.includes(e.id) ? 'edge-pulsing' : '',
      })),
    [activeFlow, pulsingEdgeIds]
  );

  const onNodesChange = useCallback(
    (changes: NodeChange[]) => {
      if (!activeFlow) return;
      const nextNodes = applyNodeChanges(changes, activeFlow.nodes) as BotFlowNode[];
      updateFlowGraph(activeFlow.id, nextNodes, activeFlow.edges);
    },
    [activeFlow, updateFlowGraph]
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) => {
      if (!activeFlow) return;
      const nextEdges = applyEdgeChanges(changes, activeFlow.edges) as BotFlowEdge[];
      updateFlowGraph(activeFlow.id, activeFlow.nodes, nextEdges);
    },
    [activeFlow, updateFlowGraph]
  );

  const onConnect = useCallback(
    (params: Connection) => {
      if (!activeFlow) return;
      soundFX.playSnap();
      const nextEdges = addEdge(params, activeFlow.edges) as BotFlowEdge[];
      updateFlowGraph(activeFlow.id, activeFlow.nodes, nextEdges);
    },
    [activeFlow, updateFlowGraph]
  );

  const searchLower = cardSearch.trim().toLowerCase();

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Top Flow Switcher Bar */}
      <div className="px-4 py-2.5 border-b border-white/[0.07] bg-[#13141a]/90 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {flows.map((f) => {
            const active = f.id === activeFlow?.id;
            return (
              <button
                key={f.id}
                onClick={() => setActiveFlowId(f.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-[12px] font-medium whitespace-nowrap border transition cursor-pointer ${
                  active
                    ? 'bg-[#0A84FF]/20 border-[#0A84FF]/50 text-white'
                    : 'bg-white/[0.04] border-white/[0.06] text-white/60 hover:text-white'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    f.enabled ? 'bg-[#30D158]' : 'bg-white/25'
                  }`}
                />
                <span>{f.name}</span>
              </button>
            );
          })}

          {newFlowPrompt ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createNewFlow(newFlowName || 'Özel Akış');
                setNewFlowName('');
                setNewFlowPrompt(false);
              }}
              className="flex items-center gap-1"
            >
              <input
                autoFocus
                type="text"
                value={newFlowName}
                onChange={(e) => setNewFlowName(e.target.value)}
                placeholder="Akış adı..."
                className="w-32 px-2.5 py-1 rounded-lg bg-black/50 border border-[#0A84FF] text-[12px] text-white focus:outline-none"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded-lg bg-[#0A84FF] text-white text-[11.5px] font-medium cursor-pointer"
              >
                Ekle
              </button>
            </form>
          ) : (
            <button
              onClick={() => setNewFlowPrompt(true)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[12px] text-white/75 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Yeni Akış</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeFlow && (
            <button
              onClick={() => toggleFlowEnabled(activeFlow.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11.5px] font-medium border transition cursor-pointer ${
                activeFlow.enabled
                  ? 'bg-[#30D158]/15 border-[#30D158]/40 text-[#30D158]'
                  : 'bg-white/[0.05] border-white/10 text-white/50'
              }`}
            >
              <Power className="w-3.5 h-3.5" />
              <span>{activeFlow.enabled ? 'Aktif' : 'Pasif'}</span>
            </button>
          )}

          <button
            onClick={autoLayoutActiveFlow}
            title="Kartları Otomatik Hizala"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[11.5px] text-white/80 cursor-pointer"
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Düzenle</span>
          </button>

          <button
            onClick={undo}
            disabled={undoCount === 0}
            title="Geri Al"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[11.5px] text-white/80 disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Left Card Deck Drawer */}
        <aside className="w-[244px] shrink-0 border-r border-white/[0.07] bg-[#121318]/90 p-3 overflow-y-auto space-y-3.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={cardSearch}
              onChange={(e) => setCardSearch(e.target.value)}
              placeholder="42 kart içinde ara..."
              className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-black/40 border border-white/10 text-[12px] text-white placeholder:text-white/35 focus:outline-none focus:border-[#0A84FF]"
            />
          </div>

          {DECK_ORDER.map((deckKey) => {
            const meta = DECK_META[deckKey];
            const items = NODE_CATALOG.filter(
              (n) =>
                n.deck === deckKey &&
                (!searchLower ||
                  n.title.toLowerCase().includes(searchLower) ||
                  n.shortDesc.toLowerCase().includes(searchLower))
            );
            if (items.length === 0) return null;

            return (
              <div key={deckKey} className="space-y-1.5">
                <div
                  className="text-[11px] font-semibold px-1.5 flex items-center gap-1.5"
                  style={{ color: meta.color }}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: meta.color }}
                  />
                  <span>{meta.title}</span>
                </div>

                <div className="space-y-1">
                  {items.map((item) => (
                    <button
                      key={item.typeId}
                      onClick={() => addNodeToActiveFlow(item.typeId)}
                      title={item.shortDesc}
                      className="w-full text-left px-2.5 py-1.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.05] hover:border-white/[0.14] transition flex items-center gap-2 cursor-pointer group"
                    >
                      <span className="text-sm shrink-0">{item.emoji}</span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[11.5px] font-medium text-white/90 truncate group-hover:text-white">
                          {item.title}
                        </div>
                      </div>
                      <Plus className="w-3.5 h-3.5 text-white/30 group-hover:text-white/80 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </aside>

        {/* React Flow Canvas */}
        <div className="flex-1 h-full relative">
          {activeFlow && (
            <ReactFlow
              nodes={activeFlow.nodes}
              edges={styledEdges}
              nodeTypes={nodeTypes}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={(_, node) => setSelectedNodeId(node.id)}
              onPaneClick={() => setSelectedNodeId(null)}
              fitView
              fitViewOptions={{ padding: 0.25 }}
              deleteKeyCode={['Backspace', 'Delete']}
            >
              <Background color="rgba(255,255,255,0.06)" gap={20} size={1} />
              <Controls />
              <MiniMap
                nodeColor={(n) => {
                  const typeId = (n.data as { typeId?: string })?.typeId;
                  if (typeId?.startsWith('trigger')) return '#FF9F0A';
                  if (typeId?.startsWith('logic')) return '#0A84FF';
                  if (typeId?.startsWith('memory')) return '#FF6B35';
                  if (typeId?.startsWith('ai')) return '#BF5AF2';
                  return '#30D158';
                }}
                maskColor="rgba(11, 12, 16, 0.72)"
              />
            </ReactFlow>
          )}

          {selectedNode && (
            <div className="absolute top-3 right-3 bottom-3 flex pointer-events-none">
              <div className="pointer-events-auto h-full">
                <NodeInspector node={selectedNode} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
