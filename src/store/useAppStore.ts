import { create } from 'zustand';
import type {
  AiProviderConfig,
  BotBlueprint,
  BotFlow,
  BotFlowEdge,
  BotFlowNode,
  BotLogEntry,
  CartridgeId,
  CharacterProfile,
  McpServerConfig,
  MockMessage,
  MockUser,
  NodeTypeId,
  QuestItem,
} from '../engine/schema';
import {
  CARTRIDGE_CATALOG,
  DEFAULT_AI_PROVIDERS,
  DEFAULT_BLUEPRINT,
  INITIAL_MOCK_USERS,
  INITIAL_QUESTS,
  PRESET_MCP_CARTRIDGES,
} from '../engine/presets';
import { getCatalogEntry } from '../engine/catalog';
import { runSimulatedEvent, type ArenaEventInput } from '../engine/simulator';
import {
  loadBlueprintNative,
  saveBlueprintNative,
  startRealBotNative,
  stopRealBotNative,
} from '../engine/bridge';
import { soundFX } from '../utils/sound';

export type AppTab = 'character' | 'canvas' | 'aimcp' | 'deploy';
export type BotRunState = 'stopped' | 'starting' | 'running' | 'error';

interface AppState {
  activeTab: AppTab;
  simulatorOpen: boolean;
  soundEnabled: boolean;
  aiCoBuilderOpen: boolean;

  blueprint: BotBlueprint;
  undoStack: BotBlueprint[];
  activeFlowId: string;
  selectedNodeId: string | null;

  pulsingNodeIds: string[];
  pulsingEdgeIds: string[];

  mockUsers: MockUser[];
  activeMockUserId: string;
  activeChannelId: string;
  messages: MockMessage[];

  quests: QuestItem[];
  botStatus: BotRunState;
  botTag: string | null;
  logs: BotLogEntry[];

  // Actions
  initFromStorage: () => Promise<void>;
  setActiveTab: (tab: AppTab) => void;
  toggleSimulator: () => void;
  toggleSound: () => void;
  setAiCoBuilderOpen: (open: boolean) => void;

  updateCharacter: (patch: Partial<CharacterProfile>) => void;
  toggleCartridge: (id: CartridgeId) => void;
  openCartridgeInCanvas: (id: CartridgeId) => void;

  // AI & MCP
  addAiProvider: (provider: AiProviderConfig) => void;
  updateAiProvider: (id: string, patch: Partial<AiProviderConfig>) => void;
  removeAiProvider: (id: string) => void;
  setDefaultAiProvider: (id: string) => void;
  upsertMcpServer: (server: McpServerConfig) => void;
  removeMcpServer: (id: string) => void;
  importMcpServers: (servers: McpServerConfig[]) => void;

  // Flows & Canvas
  setActiveFlowId: (flowId: string) => void;
  createNewFlow: (name: string) => void;
  insertGeneratedFlow: (flow: BotFlow) => void;
  toggleFlowEnabled: (flowId: string) => void;
  setSelectedNodeId: (nodeId: string | null) => void;

  updateFlowGraph: (flowId: string, nodes: BotFlowNode[], edges: BotFlowEdge[]) => void;
  addNodeToActiveFlow: (typeId: NodeTypeId, position?: { x: number; y: number }) => void;
  updateNodeConfig: (nodeId: string, patch: Record<string, unknown>, label?: string) => void;
  deleteNode: (nodeId: string) => void;
  autoLayoutActiveFlow: () => void;
  undo: () => void;

  // Simulator
  setActiveMockUserId: (userId: string) => void;
  setActiveChannelId: (channelId: string) => void;
  triggerArenaEvent: (eventInput: ArenaEventInput) => Promise<void>;
  clearArenaMessages: () => void;

  // Quests & Runner
  completeQuest: (questId: string) => void;
  addLog: (level: BotLogEntry['level'], message: string) => void;
  setBotStatus: (status: BotRunState, botTag?: string | null) => void;
  startRealBot: () => Promise<void>;
  stopRealBot: () => Promise<void>;
}

const nowTime = () =>
  new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

function pushHistory(state: AppState): BotBlueprint[] {
  return [...state.undoStack.slice(-19), structuredClone(state.blueprint)];
}

export const useAppStore = create<AppState>((set, get) => ({
  activeTab: 'character',
  simulatorOpen: true,
  soundEnabled: true,
  aiCoBuilderOpen: false,

  blueprint: structuredClone(DEFAULT_BLUEPRINT),
  undoStack: [],
  activeFlowId: DEFAULT_BLUEPRINT.flows[0].id,
  selectedNodeId: null,

  pulsingNodeIds: [],
  pulsingEdgeIds: [],

  mockUsers: structuredClone(INITIAL_MOCK_USERS),
  activeMockUserId: INITIAL_MOCK_USERS[1].id,
  activeChannelId: 'genel',
  messages: [
    {
      id: 'welcome_arena',
      channelId: 'genel',
      authorId: 'system',
      authorName: 'Antrenman Arenası',
      authorAvatar: '🏟️',
      isBot: true,
      isSystem: true,
      content:
        'Burası güvenli sahte Discord sunucun! Token almadan butonlarla veya @Bilge Baykuş yazarak tüm özellikleri test edebilirsin.',
      timestamp: nowTime(),
    },
  ],

  quests: structuredClone(INITIAL_QUESTS),
  botStatus: 'stopped',
  botTag: null,
  logs: [
    {
      id: 'init_log',
      timestamp: nowTime(),
      level: 'info',
      message: 'CordCraft v2 (Çoklu AI & MCP) hazır.',
    },
  ],

  initFromStorage: async () => {
    const saved = await loadBlueprintNative();
    if (saved && saved.flows?.length) {
      const migrated: BotBlueprint = {
        ...DEFAULT_BLUEPRINT,
        ...saved,
        aiProviders: saved.aiProviders?.length ? saved.aiProviders : DEFAULT_AI_PROVIDERS,
        mcpServers: saved.mcpServers?.length ? saved.mcpServers : PRESET_MCP_CARTRIDGES,
      };
      set({
        blueprint: migrated,
        activeFlowId: migrated.flows[0].id,
      });
    }
  },

  setActiveTab: (tab) => {
    soundFX.playSnap();
    set({ activeTab: tab });
  },

  toggleSimulator: () => set((s) => ({ simulatorOpen: !s.simulatorOpen })),

  toggleSound: () =>
    set((s) => {
      const next = !s.soundEnabled;
      soundFX.enabled = next;
      return { soundEnabled: next };
    }),

  setAiCoBuilderOpen: (open) => set({ aiCoBuilderOpen: open }),

  updateCharacter: (patch) =>
    set((s) => {
      const next: BotBlueprint = {
        ...s.blueprint,
        character: { ...s.blueprint.character, ...patch },
      };
      saveBlueprintNative(next).catch(() => {});
      return { blueprint: next };
    }),

  toggleCartridge: (id) => {
    soundFX.playSnap();
    set((s) => {
      const isEquipped = s.blueprint.equippedCartridges.includes(id);
      const equippedCartridges = isEquipped
        ? s.blueprint.equippedCartridges.filter((c) => c !== id)
        : [...s.blueprint.equippedCartridges, id];
      const meta = CARTRIDGE_CATALOG.find((c) => c.id === id);
      const flows = s.blueprint.flows.map((f) =>
        meta && meta.flowIds.includes(f.id) ? { ...f, enabled: !isEquipped } : f
      );
      const next: BotBlueprint = { ...s.blueprint, equippedCartridges, flows };
      saveBlueprintNative(next).catch(() => {});
      return { undoStack: pushHistory(s), blueprint: next };
    });
  },

  openCartridgeInCanvas: (id) => {
    const meta = CARTRIDGE_CATALOG.find((c) => c.id === id);
    const firstFlowId = meta?.flowIds[0];
    soundFX.playSnap();
    set((s) => ({
      activeTab: 'canvas',
      activeFlowId: firstFlowId ?? s.activeFlowId,
      selectedNodeId: null,
    }));
  },

  addAiProvider: (provider) =>
    set((s) => {
      const next: BotBlueprint = {
        ...s.blueprint,
        aiProviders: [...s.blueprint.aiProviders, provider],
      };
      saveBlueprintNative(next).catch(() => {});
      return { blueprint: next };
    }),

  updateAiProvider: (id, patch) =>
    set((s) => {
      const next: BotBlueprint = {
        ...s.blueprint,
        aiProviders: s.blueprint.aiProviders.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      };
      saveBlueprintNative(next).catch(() => {});
      return { blueprint: next };
    }),

  removeAiProvider: (id) =>
    set((s) => {
      const next: BotBlueprint = {
        ...s.blueprint,
        aiProviders: s.blueprint.aiProviders.filter((p) => p.id !== id),
      };
      saveBlueprintNative(next).catch(() => {});
      return { blueprint: next };
    }),

  setDefaultAiProvider: (id) =>
    set((s) => {
      const next: BotBlueprint = {
        ...s.blueprint,
        aiProviders: s.blueprint.aiProviders.map((p) => ({
          ...p,
          isDefault: p.id === id,
          enabled: p.id === id ? true : p.enabled,
        })),
      };
      saveBlueprintNative(next).catch(() => {});
      return { blueprint: next };
    }),

  upsertMcpServer: (server) =>
    set((s) => {
      const exists = s.blueprint.mcpServers.some((m) => m.id === server.id);
      const mcpServers = exists
        ? s.blueprint.mcpServers.map((m) => (m.id === server.id ? server : m))
        : [...s.blueprint.mcpServers, server];
      const next: BotBlueprint = { ...s.blueprint, mcpServers };
      saveBlueprintNative(next).catch(() => {});
      return { blueprint: next };
    }),

  removeMcpServer: (id) =>
    set((s) => {
      const next: BotBlueprint = {
        ...s.blueprint,
        mcpServers: s.blueprint.mcpServers.filter((m) => m.id !== id),
      };
      saveBlueprintNative(next).catch(() => {});
      return { blueprint: next };
    }),

  importMcpServers: (servers) =>
    set((s) => {
      const existingIds = new Set(s.blueprint.mcpServers.map((m) => m.id));
      const newOnes = servers.filter((m) => !existingIds.has(m.id));
      const next: BotBlueprint = {
        ...s.blueprint,
        mcpServers: [...s.blueprint.mcpServers, ...newOnes],
      };
      saveBlueprintNative(next).catch(() => {});
      return { blueprint: next };
    }),

  setActiveFlowId: (flowId) => set({ activeFlowId: flowId, selectedNodeId: null }),

  createNewFlow: (name) => {
    const id = `flow_${Date.now()}`;
    const newFlow: BotFlow = {
      id,
      name: name.trim() || 'Yeni Akış',
      description: 'Özel oluşturulmuş bot akışı',
      enabled: true,
      nodes: [
        {
          id: `n_${Date.now()}`,
          type: 'gameCard',
          position: { x: 120, y: 150 },
          data: {
            typeId: 'trigger.slash_command',
            label: '/merhaba Komutu',
            config: { commandName: 'merhaba', description: 'Yeni komut' },
          },
        },
      ],
      edges: [],
    };
    soundFX.playSnap();
    set((s) => {
      const next: BotBlueprint = {
        ...s.blueprint,
        flows: [...s.blueprint.flows, newFlow],
      };
      saveBlueprintNative(next).catch(() => {});
      return {
        undoStack: pushHistory(s),
        blueprint: next,
        activeFlowId: id,
        selectedNodeId: newFlow.nodes[0].id,
      };
    });
  },

  insertGeneratedFlow: (flow) => {
    soundFX.playSuccess();
    set((s) => {
      const next: BotBlueprint = {
        ...s.blueprint,
        flows: [...s.blueprint.flows, flow],
      };
      saveBlueprintNative(next).catch(() => {});
      return {
        undoStack: pushHistory(s),
        blueprint: next,
        activeTab: 'canvas',
        activeFlowId: flow.id,
        selectedNodeId: flow.nodes[0]?.id ?? null,
        aiCoBuilderOpen: false,
      };
    });
  },

  toggleFlowEnabled: (flowId) =>
    set((s) => {
      const next: BotBlueprint = {
        ...s.blueprint,
        flows: s.blueprint.flows.map((f) =>
          f.id === flowId ? { ...f, enabled: !f.enabled } : f
        ),
      };
      saveBlueprintNative(next).catch(() => {});
      return { blueprint: next };
    }),

  setSelectedNodeId: (nodeId) => {
    set({ selectedNodeId: nodeId });
    if (nodeId) get().completeQuest('quest-edit-card');
  },

  updateFlowGraph: (flowId, nodes, edges) =>
    set((s) => {
      const next: BotBlueprint = {
        ...s.blueprint,
        flows: s.blueprint.flows.map((f) => (f.id === flowId ? { ...f, nodes, edges } : f)),
      };
      saveBlueprintNative(next).catch(() => {});
      return { blueprint: next };
    }),

  addNodeToActiveFlow: (typeId, position) => {
    const entry = getCatalogEntry(typeId);
    const id = `n_${Date.now().toString(36)}`;
    soundFX.playSnap();
    set((s) => {
      const flow = s.blueprint.flows.find((f) => f.id === s.activeFlowId);
      if (!flow) return s;
      const offset = flow.nodes.length * 40;
      const newNode: BotFlowNode = {
        id,
        type: 'gameCard',
        position: position ?? { x: 180 + (offset % 240), y: 120 + (offset % 180) },
        data: {
          typeId,
          label: entry.title,
          config: structuredClone(entry.defaultConfig),
        },
      };
      const next: BotBlueprint = {
        ...s.blueprint,
        flows: s.blueprint.flows.map((f) =>
          f.id === s.activeFlowId ? { ...f, nodes: [...f.nodes, newNode] } : f
        ),
      };
      saveBlueprintNative(next).catch(() => {});
      return {
        undoStack: pushHistory(s),
        blueprint: next,
        selectedNodeId: id,
      };
    });
  },

  updateNodeConfig: (nodeId, patch, label) => {
    get().completeQuest('quest-edit-card');
    set((s) => {
      const next: BotBlueprint = {
        ...s.blueprint,
        flows: s.blueprint.flows.map((f) => {
          if (f.id !== s.activeFlowId) return f;
          return {
            ...f,
            nodes: f.nodes.map((n) =>
              n.id === nodeId
                ? {
                    ...n,
                    data: {
                      ...n.data,
                      label: label ?? n.data.label,
                      config: { ...n.data.config, ...patch },
                    },
                  }
                : n
            ),
          };
        }),
      };
      saveBlueprintNative(next).catch(() => {});
      return { blueprint: next };
    });
  },

  deleteNode: (nodeId) => {
    soundFX.playSnap();
    set((s) => {
      const next: BotBlueprint = {
        ...s.blueprint,
        flows: s.blueprint.flows.map((f) => {
          if (f.id !== s.activeFlowId) return f;
          return {
            ...f,
            nodes: f.nodes.filter((n) => n.id !== nodeId),
            edges: f.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
          };
        }),
      };
      saveBlueprintNative(next).catch(() => {});
      return {
        undoStack: pushHistory(s),
        blueprint: next,
        selectedNodeId: s.selectedNodeId === nodeId ? null : s.selectedNodeId,
      };
    });
  },

  autoLayoutActiveFlow: () => {
    soundFX.playSnap();
    set((s) => {
      const flow = s.blueprint.flows.find((f) => f.id === s.activeFlowId);
      if (!flow) return s;
      const inDegree = new Map<string, number>();
      flow.nodes.forEach((n) => inDegree.set(n.id, 0));
      flow.edges.forEach((e) => inDegree.set(e.target, (inDegree.get(e.target) ?? 0) + 1));

      const queue: { id: string; col: number }[] = [];
      flow.nodes.forEach((n) => {
        if ((inDegree.get(n.id) ?? 0) === 0) queue.push({ id: n.id, col: 0 });
      });

      const colMap = new Map<string, number>();
      const visited = new Set<string>();
      while (queue.length > 0) {
        const item = queue.shift()!;
        if (visited.has(item.id)) continue;
        visited.add(item.id);
        colMap.set(item.id, item.col);
        flow.edges
          .filter((e) => e.source === item.id)
          .forEach((e) => queue.push({ id: e.target, col: item.col + 1 }));
      }

      const rowCounter = new Map<number, number>();
      const laidOutNodes = flow.nodes.map((n) => {
        const col = colMap.get(n.id) ?? 0;
        const row = rowCounter.get(col) ?? 0;
        rowCounter.set(col, row + 1);
        return { ...n, position: { x: 60 + col * 320, y: 80 + row * 190 } };
      });

      const next: BotBlueprint = {
        ...s.blueprint,
        flows: s.blueprint.flows.map((f) =>
          f.id === s.activeFlowId ? { ...f, nodes: laidOutNodes } : f
        ),
      };
      saveBlueprintNative(next).catch(() => {});
      return { undoStack: pushHistory(s), blueprint: next };
    });
  },

  undo: () =>
    set((s) => {
      if (s.undoStack.length === 0) return s;
      const previous = s.undoStack[s.undoStack.length - 1];
      saveBlueprintNative(previous).catch(() => {});
      return {
        blueprint: previous,
        undoStack: s.undoStack.slice(0, -1),
        selectedNodeId: null,
      };
    }),

  setActiveMockUserId: (userId) => set({ activeMockUserId: userId }),
  setActiveChannelId: (channelId) => set({ activeChannelId: channelId }),

  triggerArenaEvent: async (eventInput) => {
    const state = get();
    const user = state.mockUsers.find((u) => u.id === state.activeMockUserId);
    if (!user) return;

    const event = {
      ...eventInput,
      channelId: state.activeChannelId,
      userId: user.id,
    };

    if (event.type === 'slash_command') {
      set((s) => ({
        messages: [
          ...s.messages,
          {
            id: `msg_${Date.now()}_${Math.random()}`,
            channelId: s.activeChannelId,
            authorId: user.id,
            authorName: user.name,
            authorAvatar: user.avatarEmoji,
            isBot: false,
            content: `/${event.commandName}`,
            timestamp: nowTime(),
          },
        ],
      }));
      if (event.commandName.toLowerCase() === 'zar') {
        get().completeQuest('quest-sim-dice');
      }
    } else if (event.type === 'message') {
      set((s) => ({
        messages: [
          ...s.messages,
          {
            id: `msg_${Date.now()}_${Math.random()}`,
            channelId: s.activeChannelId,
            authorId: user.id,
            authorName: user.name,
            authorAvatar: user.avatarEmoji,
            isBot: false,
            content: event.content,
            timestamp: nowTime(),
          },
        ],
      }));
    } else if (event.type === 'member_join') {
      set((s) => ({
        messages: [
          ...s.messages,
          {
            id: `msg_${Date.now()}_${Math.random()}`,
            channelId: s.activeChannelId,
            authorId: 'system',
            authorName: 'Sunucu',
            authorAvatar: '➡️',
            isBot: false,
            isSystem: true,
            content: `**${user.name}** sunucuya katıldı!`,
            timestamp: nowTime(),
          },
        ],
      }));
    } else if (event.type === 'button_click') {
      get().completeQuest('quest-welcome-btn');
    }

    await runSimulatedEvent(get().blueprint, event, {
      onPulse: (_flowId, nodeId, edgeId) => {
        soundFX.playPulse();
        set((s) => ({
          pulsingNodeIds: [...new Set([...s.pulsingNodeIds, nodeId])],
          pulsingEdgeIds: edgeId ? [...new Set([...s.pulsingEdgeIds, edgeId])] : s.pulsingEdgeIds,
        }));
      },
      onClearPulse: () => set({ pulsingNodeIds: [], pulsingEdgeIds: [] }),
      onUpdateUser: (userId, updater) =>
        set((s) => ({
          mockUsers: s.mockUsers.map((u) => (u.id === userId ? updater(u) : u)),
        })),
      onBotMessage: (msg) =>
        set((s) => ({
          messages: [
            ...s.messages,
            { ...msg, id: `msg_${Date.now()}_${Math.random()}`, timestamp: nowTime() },
          ],
        })),
      onAddReaction: (emoji) =>
        set((s) => {
          const idx = s.messages.length - 1;
          if (idx < 0) return s;
          const updated = [...s.messages];
          const target = updated[idx];
          const reactions = target.reactions ? [...target.reactions] : [];
          const existing = reactions.find((r) => r.emoji === emoji);
          if (existing) existing.count += 1;
          else reactions.push({ emoji, count: 1 });
          updated[idx] = { ...target, reactions };
          return { messages: updated };
        }),
      onLog: (level, message) => get().addLog(level, message),
      getUsers: () => get().mockUsers,
    });
  },

  clearArenaMessages: () =>
    set({
      messages: [
        {
          id: 'cleared',
          channelId: 'genel',
          authorId: 'system',
          authorName: 'Antrenman Arenası',
          authorAvatar: '🏟️',
          isBot: true,
          isSystem: true,
          content: 'Sohbet temizlendi. Yeni testler için hazır!',
          timestamp: nowTime(),
        },
      ],
    }),

  completeQuest: (questId) =>
    set((s) => {
      const target = s.quests.find((q) => q.id === questId);
      if (!target || target.completed) return s;
      soundFX.playSuccess();
      return {
        quests: s.quests.map((q) => (q.id === questId ? { ...q, completed: true } : q)),
      };
    }),

  addLog: (level, message) =>
    set((s) => ({
      logs: [
        ...s.logs.slice(-99),
        { id: `log_${Date.now()}_${Math.random()}`, timestamp: nowTime(), level, message },
      ],
    })),

  setBotStatus: (status, botTag) =>
    set((s) => ({
      botStatus: status,
      botTag: botTag !== undefined ? botTag : s.botTag,
    })),

  startRealBot: async () => {
    const state = get();
    set({ botStatus: 'starting' });
    state.addLog('info', 'Gerçek Discord bot motoru başlatılıyor...');
    try {
      await startRealBotNative(state.blueprint);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      set({ botStatus: 'error' });
      state.addLog('error', msg);
    }
  },

  stopRealBot: async () => {
    await stopRealBotNative();
    set({ botStatus: 'stopped', botTag: null });
    get().addLog('info', 'Bot durduruldu.');
  },
}));
