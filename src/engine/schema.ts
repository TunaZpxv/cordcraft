export type DeckCategory = 'trigger' | 'logic' | 'memory' | 'action' | 'ai';

export type NodeTypeId =
  // Triggers (11)
  | 'trigger.slash_command'
  | 'trigger.message_contains'
  | 'trigger.member_join'
  | 'trigger.member_leave'
  | 'trigger.button_click'
  | 'trigger.select_menu'
  | 'trigger.modal_submit'
  | 'trigger.reaction_add'
  | 'trigger.bot_mentioned'
  | 'trigger.voice_join'
  | 'trigger.schedule'
  // Logic (7)
  | 'logic.check_role'
  | 'logic.check_channel'
  | 'logic.random_chance'
  | 'logic.cooldown'
  | 'logic.profanity_filter'
  | 'logic.check_level'
  | 'logic.delay'
  // Memory & Economy (5)
  | 'memory.add_xp'
  | 'memory.leaderboard'
  | 'memory.economy_add'
  | 'memory.economy_check'
  | 'memory.set_variable'
  // Actions (16)
  | 'action.send_embed'
  | 'action.reply_text'
  | 'action.send_dm'
  | 'action.assign_role'
  | 'action.remove_role'
  | 'action.add_reaction'
  | 'action.create_thread'
  | 'action.create_ticket'
  | 'action.create_poll'
  | 'action.show_modal'
  | 'action.timeout_member'
  | 'action.kick_member'
  | 'action.ban_member'
  | 'action.purge_messages'
  | 'action.create_voice_room'
  | 'action.webhook_http'
  // AI & MCP (4)
  | 'ai.agent_reply'
  | 'ai.classifier'
  | 'ai.summarize'
  | 'ai.mcp_tool';

export type CartridgeId =
  | 'welcome-roles'
  | 'dice-minigame'
  | 'xp-levels'
  | 'mod-shield'
  | 'ticket-system'
  | 'economy-shop'
  | 'poll-announcements'
  | 'ai-mcp-assistant';

export type AiProviderKind =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'ollama'
  | 'openrouter'
  | 'groq'
  | 'custom';

export interface AiProviderConfig {
  id: string;
  name: string;
  kind: AiProviderKind;
  model: string;
  baseUrl?: string;
  enabled: boolean;
  isDefault: boolean;
  secretKeyName?: string;
}

export type McpGuardrail = 'auto_run' | 'moderator_approval' | 'admin_only';

export interface McpServerConfig {
  id: string;
  name: string;
  description: string;
  emoji: string;
  transport: 'stdio' | 'http';
  command?: string;
  args?: string[];
  url?: string;
  guardrail: McpGuardrail;
  enabled: boolean;
}

export interface CharacterProfile {
  name: string;
  avatarEmoji: string;
  accentColor: string;
  persona: 'friendly' | 'moderator' | 'dj' | 'sage';
  statusText: string;
}

export interface MockButton {
  id: string;
  label: string;
  style: 'primary' | 'secondary' | 'success' | 'danger';
  emoji?: string;
}

export interface MockSelectMenu {
  id: string;
  placeholder: string;
  options: { label: string; value: string }[];
}

export interface MockPoll {
  question: string;
  options: string[];
}

export interface MockEmbed {
  title: string;
  description: string;
  color: string;
  footer?: string;
  buttons?: MockButton[];
  selectMenu?: MockSelectMenu;
}

export interface FlowNodeData extends Record<string, unknown> {
  typeId: NodeTypeId;
  label: string;
  config: Record<string, unknown>;
}

export interface BotFlowNode {
  id: string;
  type: 'gameCard';
  position: { x: number; y: number };
  data: FlowNodeData;
}

export interface BotFlowEdge {
  id: string;
  source: string;
  sourceHandle?: string | null;
  target: string;
  targetHandle?: string | null;
}

export interface BotFlow {
  id: string;
  name: string;
  description: string;
  cartridgeId?: CartridgeId;
  enabled: boolean;
  nodes: BotFlowNode[];
  edges: BotFlowEdge[];
}

export interface BotBlueprint {
  schemaVersion: string;
  character: CharacterProfile;
  equippedCartridges: CartridgeId[];
  aiProviders: AiProviderConfig[];
  mcpServers: McpServerConfig[];
  flows: BotFlow[];
}

export interface MockUser {
  id: string;
  name: string;
  avatarEmoji: string;
  badge: string;
  roles: string[];
  xp: number;
  level: number;
  coins: number;
  timedOutUntil?: number;
}

export interface MockMessage {
  id: string;
  channelId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  isBot: boolean;
  content: string;
  embed?: MockEmbed;
  poll?: MockPoll;
  reactions?: { emoji: string; count: number }[];
  timestamp: string;
  isSystem?: boolean;
}

export interface BotLogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warn' | 'error';
  message: string;
}

export interface QuestItem {
  id: string;
  title: string;
  description: string;
  rewardBadge: string;
  completed: boolean;
}
