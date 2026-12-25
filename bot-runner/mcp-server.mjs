import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const DEFAULT_BLUEPRINT_PATH = path.join(
  os.homedir(),
  'Library',
  'Application Support',
  'com.cordcraft.studio',
  'blueprint.json'
);

const BLUEPRINT_PATH = process.env.CORDCRAFT_BLUEPRINT_PATH || DEFAULT_BLUEPRINT_PATH;

const NODE_CATALOG_SUMMARY = [
  'Triggers: trigger.slash_command, trigger.message_contains, trigger.member_join, trigger.member_leave, trigger.button_click, trigger.select_menu, trigger.modal_submit, trigger.reaction_add, trigger.bot_mentioned, trigger.voice_join, trigger.schedule',
  'Logic: logic.check_role, logic.check_channel, logic.random_chance, logic.cooldown, logic.profanity_filter, logic.check_level, logic.delay',
  'Memory/Economy: memory.add_xp, memory.leaderboard, memory.economy_add, memory.economy_check, memory.set_variable',
  'Actions: action.send_embed, action.reply_text, action.send_dm, action.assign_role, action.remove_role, action.add_reaction, action.create_thread, action.create_ticket, action.create_poll, action.show_modal, action.timeout_member, action.kick_member, action.ban_member, action.purge_messages, action.create_voice_room, action.webhook_http',
  'AI/MCP: ai.agent_reply, ai.classifier, ai.summarize, ai.mcp_tool',
];

function readBlueprint() {
  if (!fs.existsSync(BLUEPRINT_PATH)) {
    return {
      schemaVersion: '2.0.0',
      character: {
        name: 'Bilge Baykuş',
        avatarEmoji: '🦉',
        accentColor: '#0A84FF',
        persona: 'friendly',
        statusText: '/yardım',
      },
      equippedCartridges: [],
      aiProviders: [],
      mcpServers: [],
      flows: [],
    };
  }
  return JSON.parse(fs.readFileSync(BLUEPRINT_PATH, 'utf8'));
}

function writeBlueprint(bp) {
  fs.mkdirSync(path.dirname(BLUEPRINT_PATH), { recursive: true });
  fs.writeFileSync(BLUEPRINT_PATH, JSON.stringify(bp, null, 2), 'utf8');
}

const server = new Server(
  { name: 'cordcraft-mcp-server', version: '2.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'get_bot_blueprint',
      description: 'Returns the current CordCraft Discord bot blueprint (flows, nodes, AI providers, MCP cartridges).',
      inputSchema: { type: 'object', properties: {} },
    },
    {
      name: 'get_node_catalog',
      description: 'Lists all available CordCraft visual block typeIds across triggers, logic, memory, actions, and AI/MCP.',
      inputSchema: { type: 'object', properties: {} },
    },
    {
      name: 'create_bot_flow',
      description: 'Creates a complete new Discord bot feature/flow with nodes and edges in CordCraft.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Human-readable flow name' },
          description: { type: 'string', description: 'What this Discord feature does' },
          nodes: {
            type: 'array',
            description: 'Array of BotFlowNode objects ({id, type: "gameCard", position: {x,y}, data: {typeId, label, config}})',
            items: { type: 'object' },
          },
          edges: {
            type: 'array',
            description: 'Array of BotFlowEdge objects ({id, source, sourceHandle, target, targetHandle})',
            items: { type: 'object' },
          },
        },
        required: ['name', 'nodes', 'edges'],
      },
    },
    {
      name: 'add_mcp_cartridge',
      description: 'Attaches an MCP server cartridge to the Discord bot so the bot AI can use its tools.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          transport: { type: 'string', enum: ['stdio', 'http'] },
          command: { type: 'string', description: 'For stdio transport (e.g. npx)' },
          args: { type: 'array', items: { type: 'string' } },
          url: { type: 'string', description: 'For http transport' },
          guardrail: { type: 'string', enum: ['auto_run', 'moderator_approval', 'admin_only'] },
        },
        required: ['name', 'transport'],
      },
    },
    {
      name: 'delete_bot_flow',
      description: 'Deletes a flow by its ID from the CordCraft blueprint.',
      inputSchema: {
        type: 'object',
        properties: { flowId: { type: 'string' } },
        required: ['flowId'],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args = {} } = request.params;

  if (name === 'get_node_catalog') {
    return {
      content: [{ type: 'text', text: NODE_CATALOG_SUMMARY.join('\n') }],
    };
  }

  const bp = readBlueprint();

  if (name === 'get_bot_blueprint') {
    return {
      content: [{ type: 'text', text: JSON.stringify(bp, null, 2) }],
    };
  }

  if (name === 'create_bot_flow') {
    const newFlow = {
      id: `flow_mcp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      name: String(args.name || 'AI Özellik Akışı'),
      description: String(args.description || 'MCP üzerinden AI tarafından eklendi'),
      enabled: true,
      nodes: Array.isArray(args.nodes) ? args.nodes : [],
      edges: Array.isArray(args.edges) ? args.edges : [],
    };
    bp.flows = [...(bp.flows || []), newFlow];
    writeBlueprint(bp);
    return {
      content: [
        {
          type: 'text',
          text: `Yeni Discord bot akışı "${newFlow.name}" (${newFlow.id}) başarıyla CordCraft'a eklendi.`,
        },
      ],
    };
  }

  if (name === 'add_mcp_cartridge') {
    const newServer = {
      id: `mcp_${Date.now().toString(36)}`,
      name: String(args.name || 'Yeni MCP'),
      description: 'MCP üzerinden eklendi',
      emoji: '🔌',
      transport: args.transport === 'http' ? 'http' : 'stdio',
      command: args.command ? String(args.command) : undefined,
      args: Array.isArray(args.args) ? args.args.map(String) : [],
      url: args.url ? String(args.url) : undefined,
      guardrail: args.guardrail || 'auto_run',
      enabled: true,
    };
    bp.mcpServers = [...(bp.mcpServers || []), newServer];
    writeBlueprint(bp);
    return {
      content: [
        {
          type: 'text',
          text: `MCP kartuşu "${newServer.name}" bota başarıyla bağlandı.`,
        },
      ],
    };
  }

  if (name === 'delete_bot_flow') {
    const before = (bp.flows || []).length;
    bp.flows = (bp.flows || []).filter((f) => f.id !== args.flowId);
    writeBlueprint(bp);
    return {
      content: [
        {
          type: 'text',
          text:
            bp.flows.length < before
              ? `Akış (${args.flowId}) silindi.`
              : `Akış bulunamadı: ${args.flowId}`,
        },
      ],
    };
  }

  return {
    isError: true,
    content: [{ type: 'text', text: `Bilinmeyen araç: ${name}` }],
  };
});

const transport = new StdioServerTransport();
await server.connect(transport);
