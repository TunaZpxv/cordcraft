import fs from 'node:fs';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  EmbedBuilder,
  GatewayIntentBits,
  ModalBuilder,
  PermissionsBitField,
  REST,
  Routes,
  SlashCommandBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';
import { Client as McpClient } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const token = process.env.DISCORD_BOT_TOKEN;
const blueprintPath = process.env.CORDCRAFT_BLUEPRINT_PATH;
const aiSecrets = (() => {
  try {
    return JSON.parse(process.env.CORDCRAFT_AI_SECRETS_JSON || '{}');
  } catch {
    return {};
  }
})();

function emit(type, message, extra = {}) {
  console.log(JSON.stringify({ type, message, ...extra }));
}

if (!token) {
  emit('error', 'DISCORD_BOT_TOKEN bulunamadı.');
  process.exit(1);
}
if (!blueprintPath || !fs.existsSync(blueprintPath)) {
  emit('error', `Blueprint dosyası bulunamadı: ${blueprintPath}`);
  process.exit(1);
}

const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));
const xpMap = new Map();
const coinMap = new Map();
const varMap = new Map();
const cooldownMap = new Map();
const pendingApprovals = new Map();
const mcpClients = new Map();
const MAX_STEPS = 25;

// Connect enabled MCP servers
async function initMcpClients() {
  for (const srv of blueprint.mcpServers ?? []) {
    if (!srv.enabled || srv.transport !== 'stdio' || !srv.command) continue;
    try {
      const transport = new StdioClientTransport({
        command: srv.command,
        args: Array.isArray(srv.args) ? srv.args : [],
      });
      const mcp = new McpClient({ name: 'cordcraft-bot', version: '2.0.0' }, { capabilities: {} });
      await mcp.connect(transport);
      const listed = await mcp.listTools();
      mcpClients.set(srv.id, { srv, client: mcp, tools: listed.tools ?? [] });
      emit('log', `MCP kartuşu bağlandı: ${srv.name} (${(listed.tools ?? []).length} araç)`);
    } catch (err) {
      emit('warn', `MCP bağlanamadı (${srv.name}): ${err.message}`);
    }
  }
}

async function callAi(provider, messages) {
  const apiKey = provider.secretKeyName ? aiSecrets[provider.secretKeyName] : '';
  const kind = provider.kind;
  const model = provider.model;

  if (kind === 'ollama') {
    const base = (provider.baseUrl || 'http://127.0.0.1:11434').replace(/\/+$/, '');
    const res = await fetch(`${base}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, stream: false }),
    });
    const data = await res.json();
    return data?.message?.content ?? data?.response ?? '';
  }

  if (kind === 'anthropic') {
    const base = (provider.baseUrl || 'https://api.anthropic.com/v1').replace(/\/+$/, '');
    const sys = messages.find((m) => m.role === 'system')?.content;
    const res = await fetch(`${base}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey || '',
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 1024,
        ...(sys ? { system: sys } : {}),
        messages: messages.filter((m) => m.role !== 'system'),
      }),
    });
    const data = await res.json();
    return data?.content?.[0]?.text ?? '';
  }

  if (kind === 'gemini') {
    const base = (provider.baseUrl || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, '');
    const sys = messages.find((m) => m.role === 'system')?.content;
    const res = await fetch(`${base}/models/${model}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey || '',
      },
      body: JSON.stringify({
        ...(sys ? { systemInstruction: { parts: [{ text: sys }] } } : {}),
        contents: messages
          .filter((m) => m.role !== 'system')
          .map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
      }),
    });
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  }

  const defaultBases = {
    openai: 'https://api.openai.com/v1',
    openrouter: 'https://openrouter.ai/api/v1',
    groq: 'https://api.groq.com/openai/v1',
    custom: 'https://api.openai.com/v1',
  };
  const base = (provider.baseUrl || defaultBases[kind] || 'https://api.openai.com/v1').replace(/\/+$/, '');
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify({ model, messages, temperature: 0.4 }),
  });
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? '';
}

// Compute required Gateway Intents
const intents = new Set([GatewayIntentBits.Guilds]);
for (const flow of blueprint.flows ?? []) {
  if (!flow.enabled) continue;
  for (const node of flow.nodes ?? []) {
    const t = node.data?.typeId;
    if (
      t === 'trigger.message_contains' ||
      t === 'trigger.bot_mentioned' ||
      t === 'logic.profanity_filter'
    ) {
      intents.add(GatewayIntentBits.GuildMessages);
      intents.add(GatewayIntentBits.MessageContent);
    }
    if (t === 'trigger.member_join' || t === 'trigger.member_leave') {
      intents.add(GatewayIntentBits.GuildMembers);
    }
    if (t === 'trigger.reaction_add') {
      intents.add(GatewayIntentBits.GuildMessageReactions);
    }
    if (t === 'trigger.voice_join') {
      intents.add(GatewayIntentBits.GuildVoiceStates);
    }
  }
}

const client = new Client({ intents: Array.from(intents) });

function interpolate(template, userObj) {
  const xp = xpMap.get(userObj.id) ?? 0;
  const level = Math.floor(xp / 100) + 1;
  const coins = coinMap.get(userObj.id) ?? 0;
  return String(template ?? '')
    .replaceAll('{user}', `<@${userObj.id}>`)
    .replaceAll('{xp}', String(xp))
    .replaceAll('{level}', String(level))
    .replaceAll('{coins}', String(coins))
    .replaceAll('{bot}', blueprint.character?.name ?? 'CordCraft');
}

function buildEmbedAndButtons(cfg, userObj) {
  const hex = String(cfg.color ?? '#0A84FF').replace('#', '');
  const embed = new EmbedBuilder()
    .setTitle(interpolate(cfg.title ?? 'Bilgi', userObj))
    .setDescription(interpolate(cfg.description ?? ' ', userObj))
    .setColor(parseInt(hex, 16) || 0x0a84ff);
  if (cfg.footer) embed.setFooter({ text: interpolate(cfg.footer, userObj) });

  const components = [];
  if (Array.isArray(cfg.buttons) && cfg.buttons.length > 0) {
    const row = new ActionRowBuilder();
    for (const b of cfg.buttons.slice(0, 5)) {
      const style =
        b.style === 'success'
          ? ButtonStyle.Success
          : b.style === 'danger'
          ? ButtonStyle.Danger
          : b.style === 'secondary'
          ? ButtonStyle.Secondary
          : ButtonStyle.Primary;
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(String(b.id ?? `btn_${Math.random()}`))
          .setLabel(String(b.label ?? 'Buton'))
          .setStyle(style)
      );
    }
    components.push(row);
  }
  return { embeds: [embed], components };
}

async function runMcpToolWithGuardrail(entry, toolName, toolArgs, ctx, sendReply) {
  const guardrail = entry.srv.guardrail;
  const isAdmin = ctx.member?.permissions?.has(PermissionsBitField.Flags.Administrator);

  if (guardrail === 'admin_only' && !isAdmin) {
    await sendReply({ content: '🔴 Bu MCP aracını yalnızca sunucu yöneticileri kullanabilir.' });
    return null;
  }

  if (guardrail === 'moderator_approval' && !isAdmin) {
    const approveId = `mcp_ok_${Date.now()}`;
    const cancelId = `mcp_no_${Date.now()}`;
    pendingApprovals.set(approveId, { entry, toolName, toolArgs, channel: ctx.channel });
    pendingApprovals.set(cancelId, { cancel: true });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(approveId).setLabel('✅ Onayla').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId(cancelId).setLabel('❌ İptal').setStyle(ButtonStyle.Danger)
    );
    await sendReply({
      content: `🟡 **AI Ajan Onayı İstiyor:** \`${entry.srv.name} -> ${toolName}\` aracını çalıştırmak için yetkili onayı bekleniyor.`,
      components: [row],
    });
    return null;
  }

  const result = await entry.client.callTool({ name: toolName, arguments: toolArgs });
  return (result.content ?? []).map((c) => c.text || '').join('\n');
}

async function executeFlow(flow, startNode, ctx) {
  let current = startNode;
  let steps = 0;
  let replied = false;

  const sendReply = async (payload) => {
    if (ctx.interaction) {
      if (!replied && !ctx.interaction.replied && !ctx.interaction.deferred) {
        replied = true;
        await ctx.interaction.reply(payload);
      } else {
        await ctx.interaction.followUp(payload);
      }
    } else if (ctx.channel?.send) {
      await ctx.channel.send(payload);
    }
  };

  while (current && steps < MAX_STEPS) {
    steps += 1;
    const cfg = current.data?.config ?? {};
    const typeId = current.data?.typeId;
    let nextHandle = 'exec';

    if (typeId === 'logic.check_role') {
      const target = String(cfg.roleName ?? '').toLowerCase();
      nextHandle = ctx.member?.roles?.cache?.some((r) => r.name.toLowerCase() === target) ? 'true' : 'false';
    } else if (typeId === 'logic.check_channel') {
      nextHandle = ctx.channel?.name?.toLowerCase() === String(cfg.channelName ?? '').toLowerCase() ? 'true' : 'false';
    } else if (typeId === 'logic.check_level') {
      const lvl = Math.floor((xpMap.get(ctx.user.id) ?? 0) / 100) + 1;
      nextHandle = lvl >= Number(cfg.minLevel ?? 3) ? 'true' : 'false';
    } else if (typeId === 'logic.random_chance') {
      nextHandle = Math.random() * 100 < Number(cfg.percent ?? 50) ? 'true' : 'false';
    } else if (typeId === 'logic.cooldown') {
      const key = `${flow.id}:${current.id}:${ctx.user.id}`;
      const last = cooldownMap.get(key) ?? 0;
      if (Date.now() - last < Number(cfg.seconds ?? 5) * 1000) nextHandle = 'false';
      else {
        cooldownMap.set(key, Date.now());
        nextHandle = 'true';
      }
    } else if (typeId === 'logic.profanity_filter') {
      const text = String(ctx.content ?? '').toLowerCase();
      const words = String(cfg.bannedWords ?? '').split(',').map((w) => w.trim().toLowerCase()).filter(Boolean);
      nextHandle = words.some((w) => text.includes(w)) ? 'true' : 'false';
    } else if (typeId === 'logic.delay') {
      await new Promise((r) => setTimeout(r, Math.min(15, Number(cfg.seconds ?? 1)) * 1000));
    } else if (typeId === 'memory.add_xp') {
      xpMap.set(ctx.user.id, (xpMap.get(ctx.user.id) ?? 0) + Number(cfg.amount ?? 25));
    } else if (typeId === 'memory.economy_add') {
      coinMap.set(ctx.user.id, Math.max(0, (coinMap.get(ctx.user.id) ?? 0) + Number(cfg.amount ?? 100)));
    } else if (typeId === 'memory.economy_check') {
      nextHandle = (coinMap.get(ctx.user.id) ?? 0) >= Number(cfg.requiredCoins ?? 100) ? 'true' : 'false';
    } else if (typeId === 'memory.set_variable') {
      varMap.set(String(cfg.key ?? 'var'), interpolate(cfg.value ?? '', ctx.user));
    } else if (typeId === 'memory.leaderboard') {
      const entries =
        Array.from(xpMap.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10)
          .map(([uid, xp], i) => `${i + 1}. <@${uid}> — **${xp} XP**`)
          .join('\n') || 'Henüz XP kazanan üye yok.';
      await sendReply({
        embeds: [new EmbedBuilder().setTitle(String(cfg.title ?? '🏆 Sunucu XP Liderleri')).setDescription(entries).setColor(0x0a84ff)],
      });
    } else if (typeId === 'action.send_embed') {
      await sendReply(buildEmbedAndButtons(cfg, ctx.user));
    } else if (typeId === 'action.reply_text') {
      await sendReply({ content: interpolate(cfg.text ?? 'Merhaba!', ctx.user) });
    } else if (typeId === 'action.send_dm') {
      await ctx.user.send(interpolate(cfg.text ?? '', ctx.user)).catch(() => {});
    } else if (typeId === 'action.assign_role' || typeId === 'action.remove_role') {
      const roleName = String(cfg.roleName ?? '').trim().toLowerCase();
      const role = ctx.guild?.roles?.cache?.find((r) => r.name.toLowerCase() === roleName);
      if (role && ctx.member) {
        if (typeId === 'action.assign_role') await ctx.member.roles.add(role).catch(() => {});
        else await ctx.member.roles.remove(role).catch(() => {});
      }
    } else if (typeId === 'action.add_reaction') {
      await ctx.message?.react?.(String(cfg.emoji ?? '✨')).catch(() => {});
    } else if (typeId === 'action.create_thread') {
      await ctx.message?.startThread?.({ name: interpolate(cfg.threadName ?? 'Tartışma', ctx.user).slice(0, 90) }).catch(() => {});
    } else if (typeId === 'action.create_ticket' && ctx.guild) {
      const ch = await ctx.guild.channels
        .create({
          name: `${String(cfg.prefix ?? 'bilet')}-${ctx.user.username}`.slice(0, 80),
          type: ChannelType.GuildText,
          permissionOverwrites: [
            { id: ctx.guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
            { id: ctx.user.id, allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages] },
          ],
        })
        .catch(() => null);
      if (ch) {
        await ch.send(interpolate(cfg.welcomeText ?? 'Destek talebin açıldı!', ctx.user));
        await sendReply({ content: `🎫 Destek biletin oluşturuldu: <#${ch.id}>`, ephemeral: true });
      }
    } else if (typeId === 'action.create_poll') {
      const opts = String(cfg.options ?? 'Evet, Hayır').split(',').map((s) => ({ text: s.trim().slice(0, 55) })).filter((o) => o.text);
      await sendReply({
        poll: { question: { text: String(cfg.question ?? 'Anket') }, answers: opts.slice(0, 10), duration: 24 },
      }).catch(async () => {
        await sendReply({ content: `📊 **${cfg.question}**\n${opts.map((o, i) => `${i + 1}. ${o.text}`).join('\n')}` });
      });
    } else if (typeId === 'action.show_modal' && ctx.interaction && !replied) {
      const modal = new ModalBuilder().setCustomId(String(cfg.modalId ?? 'modal')).setTitle(String(cfg.title ?? 'Form'));
      const input = new TextInputBuilder()
        .setCustomId('field_1')
        .setLabel(String(cfg.fieldLabel ?? 'Yanıtın'))
        .setStyle(TextInputStyle.Paragraph);
      modal.addComponents(new ActionRowBuilder().addComponents(input));
      replied = true;
      await ctx.interaction.showModal(modal);
    } else if (typeId === 'action.timeout_member') {
      await ctx.member?.timeout?.(Number(cfg.minutes ?? 5) * 60_000, String(cfg.reason ?? '')).catch(() => {});
    } else if (typeId === 'action.kick_member') {
      await ctx.member?.kick?.(String(cfg.reason ?? '')).catch(() => {});
    } else if (typeId === 'action.ban_member') {
      await ctx.member?.ban?.({ reason: String(cfg.reason ?? '') }).catch(() => {});
    } else if (typeId === 'action.purge_messages') {
      await ctx.channel?.bulkDelete?.(Math.min(100, Number(cfg.count ?? 10)), true).catch(() => {});
    } else if (typeId === 'action.create_voice_room' && ctx.guild) {
      await ctx.guild.channels
        .create({ name: interpolate(cfg.roomName ?? 'Oda', ctx.user).slice(0, 80), type: ChannelType.GuildVoice })
        .catch(() => {});
    } else if (typeId === 'action.webhook_http' && cfg.url) {
      await fetch(String(cfg.url), {
        method: String(cfg.method ?? 'POST'),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: ctx.user.username, userId: ctx.user.id }),
      }).catch(() => {});
    } else if (typeId === 'ai.agent_reply' || typeId === 'ai.summarize') {
      const providers = blueprint.aiProviders ?? [];
      const provider =
        providers.find((p) => p.id === cfg.providerId && p.enabled) ??
        providers.find((p) => p.isDefault && p.enabled) ??
        providers.find((p) => p.enabled);

      if (provider) {
        if (ctx.interaction && !replied) {
          replied = true;
          await ctx.interaction.deferReply();
        }
        const prompt = ctx.content || `Kullanıcı ${ctx.user.username} bir komut çalıştırdı.`;
        const reply = await callAi(provider, [
          { role: 'system', content: String(cfg.systemPrompt ?? 'Yardımcı bir Discord botusun.') },
          { role: 'user', content: prompt },
        ]).catch((e) => `AI hatası: ${e.message}`);
        if (ctx.interaction) await ctx.interaction.editReply(reply.slice(0, 1950));
        else await ctx.channel?.send?.(reply.slice(0, 1950));
      }
    } else if (typeId === 'ai.mcp_tool') {
      const entry = mcpClients.get(String(cfg.mcpServerId ?? ''));
      if (entry && cfg.toolName) {
        const out = await runMcpToolWithGuardrail(entry, String(cfg.toolName), {}, ctx, sendReply);
        if (out) await sendReply({ content: out.slice(0, 1900) });
      }
    }

    const edge = (flow.edges ?? []).find((e) => e.source === current.id && (e.sourceHandle ?? 'exec') === nextHandle);
    if (!edge) break;
    current = (flow.nodes ?? []).find((n) => n.id === edge.target);
  }
}

client.once('clientReady', async () => {
  await initMcpClients();
  emit('ready', `Bot Discord’a bağlandı: ${client.user.tag}`, { botTag: client.user.tag });
  if (blueprint.character?.statusText) client.user.setActivity(blueprint.character.statusText);

  const slashCmds = [];
  for (const flow of blueprint.flows ?? []) {
    if (!flow.enabled) continue;
    for (const node of flow.nodes ?? []) {
      if (node.data?.typeId === 'trigger.slash_command') {
        const name = String(node.data.config?.commandName ?? '').trim().toLowerCase();
        const desc = String(node.data.config?.description ?? 'CordCraft komutu').slice(0, 100);
        if (name && !slashCmds.some((c) => c.name === name)) {
          slashCmds.push(new SlashCommandBuilder().setName(name).setDescription(desc || 'Komut').toJSON());
        }
      }
    }
  }
  if (slashCmds.length > 0) {
    const rest = new REST({ version: '10' }).setToken(token);
    await rest.put(Routes.applicationCommands(client.user.id), { body: slashCmds }).catch(() => {});
    emit('log', `${slashCmds.length} Slash Komutu senkronize edildi.`);
  }
});

client.on('interactionCreate', async (interaction) => {
  if (interaction.isButton() && pendingApprovals.has(interaction.customId)) {
    const req = pendingApprovals.get(interaction.customId);
    pendingApprovals.delete(interaction.customId);
    if (req.cancel) {
      await interaction.reply({ content: '❌ İşlem iptal edildi.', ephemeral: true });
      return;
    }
    const res = await req.entry.client.callTool({ name: req.toolName, arguments: req.toolArgs });
    const text = (res.content ?? []).map((c) => c.text || '').join('\n');
    await interaction.reply({ content: `✅ Onaylandı ve çalıştırıldı:\n${text.slice(0, 1800)}` });
    return;
  }

  for (const flow of blueprint.flows ?? []) {
    if (!flow.enabled) continue;
    for (const node of flow.nodes ?? []) {
      const t = node.data?.typeId;
      const cfg = node.data?.config ?? {};
      const matched =
        (interaction.isChatInputCommand() && t === 'trigger.slash_command' && String(cfg.commandName).toLowerCase() === interaction.commandName) ||
        (interaction.isButton() && t === 'trigger.button_click' && String(cfg.buttonId) === interaction.customId) ||
        (interaction.isStringSelectMenu() && t === 'trigger.select_menu' && String(cfg.menuId) === interaction.customId) ||
        (interaction.isModalSubmit() && t === 'trigger.modal_submit' && String(cfg.modalId) === interaction.customId);
      if (matched) {
        await executeFlow(flow, node, {
          interaction,
          user: interaction.user,
          member: interaction.member,
          guild: interaction.guild,
          channel: interaction.channel,
        });
      }
    }
  }
});

client.on('messageCreate', async (message) => {
  if (message.author.bot) return;
  for (const flow of blueprint.flows ?? []) {
    if (!flow.enabled) continue;
    for (const node of flow.nodes ?? []) {
      const t = node.data?.typeId;
      const kw = String(node.data?.config?.keyword ?? '').trim().toLowerCase();
      if (
        (t === 'trigger.message_contains' && (!kw || message.content.toLowerCase().includes(kw))) ||
        (t === 'trigger.bot_mentioned' && message.mentions.has(client.user))
      ) {
        await executeFlow(flow, node, {
          message,
          content: message.content,
          user: message.author,
          member: message.member,
          guild: message.guild,
          channel: message.channel,
        });
      }
    }
  }
});

client.on('guildMemberAdd', async (member) => {
  const channel = member.guild.systemChannel ?? member.guild.channels.cache.find((c) => c.isTextBased());
  for (const flow of blueprint.flows ?? []) {
    if (!flow.enabled) continue;
    for (const node of flow.nodes ?? []) {
      if (node.data?.typeId === 'trigger.member_join') {
        await executeFlow(flow, node, { user: member.user, member, guild: member.guild, channel });
      }
    }
  }
});

client.on('guildMemberRemove', async (member) => {
  const channel = member.guild.systemChannel ?? member.guild.channels.cache.find((c) => c.isTextBased());
  for (const flow of blueprint.flows ?? []) {
    if (!flow.enabled) continue;
    for (const node of flow.nodes ?? []) {
      if (node.data?.typeId === 'trigger.member_leave') {
        await executeFlow(flow, node, { user: member.user, member, guild: member.guild, channel });
      }
    }
  }
});

client.login(token).catch((err) => {
  emit('error', `Discord giriş hatası: ${err.message}`);
  process.exit(1);
});
