import { callAiProvider } from './aiService';
import type {
  BotBlueprint,
  BotFlow,
  BotFlowNode,
  MockButton,
  MockEmbed,
  MockMessage,
  MockUser,
} from './schema';

export type ArenaEventInput =
  | { type: 'slash_command'; commandName: string }
  | { type: 'message'; content: string }
  | { type: 'member_join' }
  | { type: 'member_leave' }
  | { type: 'button_click'; buttonId: string }
  | { type: 'select_menu'; menuId: string; value: string }
  | { type: 'reaction_add'; emoji: string }
  | { type: 'voice_join'; channelName: string };

export type SimEvent = ArenaEventInput & { channelId: string; userId: string };

export interface SimCallbacks {
  onPulse: (flowId: string, nodeId: string, edgeId?: string) => void;
  onClearPulse: () => void;
  onUpdateUser: (userId: string, updater: (u: MockUser) => MockUser) => void;
  onBotMessage: (msg: Omit<MockMessage, 'id' | 'timestamp'>) => void;
  onAddReaction: (emoji: string) => void;
  onLog: (level: 'info' | 'success' | 'warn' | 'error', message: string) => void;
  getUsers: () => MockUser[];
}

const MAX_STEPS_PER_FLOW = 25;
const cooldownTracker = new Map<string, number>();
const localVariables = new Map<string, string>();

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function interpolate(template: string, user: MockUser, botName: string): string {
  return template
    .replaceAll('{user}', `@${user.name}`)
    .replaceAll('{xp}', String(user.xp))
    .replaceAll('{level}', String(user.level))
    .replaceAll('{coins}', String(user.coins ?? 0))
    .replaceAll('{bot}', botName);
}

function matchesTrigger(node: BotFlowNode, event: SimEvent, botName: string): boolean {
  const cfg = node.data.config;
  switch (node.data.typeId) {
    case 'trigger.slash_command':
      return (
        event.type === 'slash_command' &&
        String(cfg.commandName ?? '').trim().toLowerCase() ===
          event.commandName.trim().toLowerCase()
      );
    case 'trigger.member_join':
      return event.type === 'member_join';
    case 'trigger.member_leave':
      return event.type === 'member_leave';
    case 'trigger.button_click':
      return (
        event.type === 'button_click' &&
        String(cfg.buttonId ?? '').trim() === event.buttonId.trim()
      );
    case 'trigger.select_menu':
      return (
        event.type === 'select_menu' &&
        (!cfg.menuId || String(cfg.menuId).trim() === event.menuId.trim())
      );
    case 'trigger.reaction_add':
      return (
        event.type === 'reaction_add' &&
        (!cfg.emoji || String(cfg.emoji).trim() === event.emoji.trim())
      );
    case 'trigger.voice_join':
      return event.type === 'voice_join';
    case 'trigger.message_contains': {
      if (event.type !== 'message') return false;
      const kw = String(cfg.keyword ?? '').trim().toLowerCase();
      if (!kw) return true;
      return event.content.toLowerCase().includes(kw);
    }
    case 'trigger.bot_mentioned':
      return (
        event.type === 'message' &&
        (event.content.toLowerCase().includes(`@${botName.toLowerCase()}`) ||
          event.content.toLowerCase().includes('@bot'))
      );
    default:
      return false;
  }
}

async function executeFlowFromNode(
  flow: BotFlow,
  startNode: BotFlowNode,
  event: SimEvent,
  blueprint: BotBlueprint,
  cb: SimCallbacks
) {
  let current: BotFlowNode | undefined = startNode;
  let incomingEdgeId: string | undefined;
  let steps = 0;

  while (current && steps < MAX_STEPS_PER_FLOW) {
    steps += 1;
    cb.onPulse(flow.id, current.id, incomingEdgeId);
    await sleep(190);

    const user = cb.getUsers().find((u) => u.id === event.userId);
    if (!user) break;

    const cfg = current.data.config;
    let nextHandle = 'exec';

    switch (current.data.typeId) {
      case 'logic.check_role': {
        const targetRole = String(cfg.roleName ?? '').trim().toLowerCase();
        const hasRole = user.roles.some((r) => r.toLowerCase() === targetRole);
        nextHandle = hasRole ? 'true' : 'false';
        cb.onLog('info', `[Simülatör] Rol Kontrolü (${cfg.roleName}): ${hasRole ? 'Evet' : 'Hayır'}`);
        break;
      }
      case 'logic.check_channel': {
        const targetCh = String(cfg.channelName ?? 'genel').trim().toLowerCase();
        nextHandle = event.channelId.toLowerCase() === targetCh ? 'true' : 'false';
        break;
      }
      case 'logic.check_level': {
        const minLvl = Number(cfg.minLevel ?? 3);
        nextHandle = user.level >= minLvl ? 'true' : 'false';
        break;
      }
      case 'logic.random_chance': {
        const pct = Math.max(0, Math.min(100, Number(cfg.percent ?? 50)));
        const win = Math.random() * 100 < pct;
        nextHandle = win ? 'true' : 'false';
        cb.onLog('info', `[Simülatör] Şans Zarı (%${pct}): ${win ? 'Tuttu!' : 'Tutmadı'}`);
        break;
      }
      case 'logic.cooldown': {
        const secs = Math.max(1, Number(cfg.seconds ?? 5));
        const key = `${flow.id}:${current.id}:${user.id}`;
        const last = cooldownTracker.get(key) ?? 0;
        const now = Date.now();
        if (now - last < secs * 1000) {
          nextHandle = 'false';
          cb.onLog('warn', `[Simülatör] ${user.name} bekleme süresinde (${secs}s).`);
        } else {
          cooldownTracker.set(key, now);
          nextHandle = 'true';
        }
        break;
      }
      case 'logic.profanity_filter': {
        const text = event.type === 'message' ? event.content.toLowerCase() : '';
        const words = String(cfg.bannedWords ?? '')
          .split(',')
          .map((w) => w.trim().toLowerCase())
          .filter(Boolean);
        const violated = words.some((w) => text.includes(w));
        nextHandle = violated ? 'true' : 'false';
        if (violated) cb.onLog('warn', `[Simülatör] Kalkan ihlal yakaladı (${user.name}).`);
        break;
      }
      case 'logic.delay': {
        const secs = Math.min(5, Math.max(0.2, Number(cfg.seconds ?? 1)));
        await sleep(secs * 1000);
        break;
      }

      // Memory & Economy
      case 'memory.add_xp': {
        const amount = Number(cfg.amount ?? 25);
        cb.onUpdateUser(user.id, (u) => {
          const newXp = Math.max(0, u.xp + amount);
          const newLevel = Math.floor(newXp / 100) + 1;
          return { ...u, xp: newXp, level: newLevel };
        });
        cb.onLog('success', `[Simülatör] ${user.name} +${amount} XP kazandı.`);
        break;
      }
      case 'memory.leaderboard': {
        const sorted = [...cb.getUsers()].sort((a, b) => b.xp - a.xp);
        const lines = sorted
          .map(
            (u, idx) =>
              `${idx === 0 ? '🥇' : idx === 1 ? '🥈' : '🥉'} **${u.name}** — ${u.xp} XP (Sv. ${u.level})`
          )
          .join('\n');
        cb.onBotMessage({
          channelId: event.channelId,
          authorId: 'bot',
          authorName: blueprint.character.name,
          authorAvatar: blueprint.character.avatarEmoji,
          isBot: true,
          content: '',
          embed: {
            title: String(cfg.title ?? '🏆 Sunucu XP Sıralaması'),
            description: lines,
            color: '#0A84FF',
            footer: `${blueprint.character.name} • Canlı Sıralama`,
          },
        });
        break;
      }
      case 'memory.economy_add': {
        const amount = Number(cfg.amount ?? 100);
        cb.onUpdateUser(user.id, (u) => ({
          ...u,
          coins: Math.max(0, (u.coins ?? 0) + amount),
        }));
        cb.onLog('success', `[Simülatör] ${user.name} cüzdanı ${amount >= 0 ? '+' : ''}${amount} Altın güncellendi.`);
        break;
      }
      case 'memory.economy_check': {
        const req = Number(cfg.requiredCoins ?? 100);
        nextHandle = (user.coins ?? 0) >= req ? 'true' : 'false';
        break;
      }
      case 'memory.set_variable': {
        const key = String(cfg.key ?? 'var');
        const val = interpolate(String(cfg.value ?? ''), user, blueprint.character.name);
        localVariables.set(key, val);
        cb.onLog('info', `[Simülatör] Hafıza kaydedildi: ${key} = ${val}`);
        break;
      }

      // Actions
      case 'action.send_embed': {
        const rawButtons = Array.isArray(cfg.buttons) ? (cfg.buttons as MockButton[]) : [];
        const embed: MockEmbed = {
          title: interpolate(String(cfg.title ?? 'Bilgi'), user, blueprint.character.name),
          description: interpolate(String(cfg.description ?? ''), user, blueprint.character.name),
          color: String(cfg.color ?? '#0A84FF'),
          footer: cfg.footer ? interpolate(String(cfg.footer), user, blueprint.character.name) : undefined,
          buttons: rawButtons,
        };
        cb.onBotMessage({
          channelId: event.channelId,
          authorId: 'bot',
          authorName: blueprint.character.name,
          authorAvatar: blueprint.character.avatarEmoji,
          isBot: true,
          content: '',
          embed,
        });
        break;
      }
      case 'action.reply_text': {
        cb.onBotMessage({
          channelId: event.channelId,
          authorId: 'bot',
          authorName: blueprint.character.name,
          authorAvatar: blueprint.character.avatarEmoji,
          isBot: true,
          content: interpolate(String(cfg.text ?? 'Merhaba!'), user, blueprint.character.name),
        });
        break;
      }
      case 'action.send_dm': {
        cb.onBotMessage({
          channelId: event.channelId,
          authorId: 'bot',
          authorName: `${blueprint.character.name} (DM)`,
          authorAvatar: '📩',
          isBot: true,
          content: `📩 **[Özel Mesaj -> ${user.name}]:** ${interpolate(String(cfg.text ?? ''), user, blueprint.character.name)}`,
        });
        break;
      }
      case 'action.assign_role': {
        const roleName = String(cfg.roleName ?? 'Oyuncu').trim();
        if (roleName) {
          cb.onUpdateUser(user.id, (u) => ({
            ...u,
            roles: u.roles.includes(roleName) ? u.roles : [...u.roles, roleName],
          }));
          cb.onLog('success', `[Simülatör] ${user.name} kullanıcısına "${roleName}" rolü verildi.`);
        }
        break;
      }
      case 'action.remove_role': {
        const roleName = String(cfg.roleName ?? '').trim().toLowerCase();
        cb.onUpdateUser(user.id, (u) => ({
          ...u,
          roles: u.roles.filter((r) => r.toLowerCase() !== roleName),
        }));
        cb.onLog('info', `[Simülatör] ${user.name} kullanıcısından "${cfg.roleName}" rolü alındı.`);
        break;
      }
      case 'action.add_reaction': {
        cb.onAddReaction(String(cfg.emoji ?? '✨'));
        break;
      }
      case 'action.create_thread': {
        const tName = interpolate(String(cfg.threadName ?? '{user} Tartışması'), user, blueprint.character.name);
        cb.onBotMessage({
          channelId: event.channelId,
          authorId: 'system',
          authorName: 'Alt Başlık',
          authorAvatar: '🧵',
          isBot: true,
          isSystem: true,
          content: `🧵 Yeni alt başlık oluşturuldu: **${tName}**`,
        });
        break;
      }
      case 'action.create_ticket': {
        const prefix = String(cfg.prefix ?? 'bilet');
        const chName = `${prefix}-${user.name.split(' ')[0].toLowerCase()}`;
        cb.onBotMessage({
          channelId: event.channelId,
          authorId: 'bot',
          authorName: blueprint.character.name,
          authorAvatar: blueprint.character.avatarEmoji,
          isBot: true,
          content: '',
          embed: {
            title: `🎫 Destek Bileti Oluşturuldu (#${chName})`,
            description: interpolate(String(cfg.welcomeText ?? 'Destek talebin açıldı.'), user, blueprint.character.name),
            color: '#64D2FF',
            footer: 'Yalnızca sen ve yetkililer görebilir',
          },
        });
        break;
      }
      case 'action.create_poll': {
        const options = String(cfg.options ?? 'Evet, Hayır')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        cb.onBotMessage({
          channelId: event.channelId,
          authorId: 'bot',
          authorName: blueprint.character.name,
          authorAvatar: blueprint.character.avatarEmoji,
          isBot: true,
          content: '',
          poll: {
            question: String(cfg.question ?? 'Topluluk Anketi'),
            options,
          },
        });
        break;
      }
      case 'action.show_modal': {
        cb.onBotMessage({
          channelId: event.channelId,
          authorId: 'system',
          authorName: 'Form (Modal)',
          authorAvatar: '🪟',
          isBot: true,
          isSystem: true,
          content: `🪟 Kullanıcıya **"${String(cfg.title ?? 'Form')}"** penceresi gösterildi.`,
        });
        break;
      }
      case 'action.timeout_member': {
        const minutes = Number(cfg.minutes ?? 5);
        cb.onUpdateUser(user.id, (u) => ({
          ...u,
          timedOutUntil: Date.now() + minutes * 60_000,
        }));
        cb.onLog('warn', `[Simülatör] ${user.name} ${minutes} dk susturuldu.`);
        break;
      }
      case 'action.kick_member':
        cb.onLog('warn', `[Simülatör] ${user.name} sunucudan atıldı (${String(cfg.reason ?? '')}).`);
        break;
      case 'action.ban_member':
        cb.onLog('error', `[Simülatör] ${user.name} sunucudan yasaklandı (${String(cfg.reason ?? '')}).`);
        break;
      case 'action.purge_messages':
        cb.onLog('info', `[Simülatör] Kanaldaki son ${Number(cfg.count ?? 10)} mesaj temizlendi.`);
        break;
      case 'action.create_voice_room':
        cb.onLog(
          'success',
          `[Simülatör] Özel ses kanalı açıldı: 🔊 ${interpolate(String(cfg.roomName ?? 'Oda'), user, blueprint.character.name)}`
        );
        break;
      case 'action.webhook_http':
        cb.onLog('info', `[Simülatör] Webhook çağrısı simüle edildi -> ${String(cfg.url ?? '')}`);
        break;

      // AI & MCP
      case 'ai.agent_reply':
      case 'ai.summarize': {
        const providers = blueprint.aiProviders ?? [];
        const targetId = String(cfg.providerId ?? 'default');
        const provider =
          providers.find((p) => p.id === targetId && p.enabled) ??
          providers.find((p) => p.isDefault && p.enabled) ??
          providers.find((p) => p.enabled);
        const activeMcps = (blueprint.mcpServers ?? [])
          .filter((m) => m.enabled)
          .map((m) => m.name);

        const userPrompt =
          event.type === 'message'
            ? event.content
            : `Kullanıcı (${user.name}) ${current.data.label} tetikledi.`;
        const sysPrompt = `${String(cfg.systemPrompt ?? 'Yardımcı bir Discord botusun.')}${
          activeMcps.length > 0 ? ` Bağlı MCP Araçları: ${activeMcps.join(', ')}.` : ''
        }`;

        let reply = '';
        if (provider) {
          try {
            cb.onLog('info', `[AI] ${provider.name} (${provider.model}) yanıt üretiyor...`);
            reply = await callAiProvider(provider, [
              { role: 'system', content: sysPrompt },
              { role: 'user', content: userPrompt },
            ]);
          } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            cb.onLog('warn', `[AI Önizleme] ${msg}`);
          }
        }

        if (!reply) {
          reply = `🧠 **[${provider?.name ?? 'AI Simülatörü'}]** Merhaba ${user.name}! Sorunu aldım: *"${userPrompt}"*.${
            activeMcps.length > 0
              ? `\n🔌 Aktif MCP Kartuşları: ${activeMcps.join(', ')}`
              : '\n💡 *AI & MCP sekmesinden Ollama veya API anahtarı ekleyerek gerçek canlı AI yanıtları alabilirsin.*'
          }`;
        }

        cb.onBotMessage({
          channelId: event.channelId,
          authorId: 'bot',
          authorName: blueprint.character.name,
          authorAvatar: blueprint.character.avatarEmoji,
          isBot: true,
          content: reply,
        });
        break;
      }
      case 'ai.classifier': {
        const text = event.type === 'message' ? event.content.toLowerCase() : '';
        if (text.includes('yardım') || text.includes('nasıl') || text.includes('?')) {
          nextHandle = 'support';
        } else if (text.includes('spam') || text.includes('küfür')) {
          nextHandle = 'toxic';
        } else {
          nextHandle = 'positive';
        }
        cb.onLog('info', `[AI Sınıflandırıcı] Niyet algılandı: ${nextHandle}`);
        break;
      }
      case 'ai.mcp_tool': {
        const srv = (blueprint.mcpServers ?? []).find((m) => m.id === cfg.mcpServerId);
        cb.onLog(
          'info',
          `[MCP] "${srv?.name ?? 'MCP Kartuşu'}" aracı (${String(cfg.toolName || 'varsayılan')}) çalıştırıldı.`
        );
        break;
      }
      default:
        break;
    }

    const outgoingEdge = flow.edges.find(
      (e) => e.source === current!.id && (e.sourceHandle ?? 'exec') === nextHandle
    );
    if (!outgoingEdge) break;

    incomingEdgeId = outgoingEdge.id;
    current = flow.nodes.find((n) => n.id === outgoingEdge.target);
  }

  if (steps >= MAX_STEPS_PER_FLOW) {
    cb.onLog('error', `[Sigorta] "${flow.name}" akışı 25 adım sınırına ulaştığı için durduruldu.`);
  }
}

export async function runSimulatedEvent(
  blueprint: BotBlueprint,
  event: SimEvent,
  cb: SimCallbacks
) {
  let matchedAny = false;
  for (const flow of blueprint.flows) {
    if (!flow.enabled) continue;
    const triggers = flow.nodes.filter((n) =>
      matchesTrigger(n, event, blueprint.character.name)
    );
    for (const trig of triggers) {
      matchedAny = true;
      await executeFlowFromNode(flow, trig, event, blueprint, cb);
    }
  }

  if (!matchedAny && event.type === 'slash_command') {
    cb.onBotMessage({
      channelId: event.channelId,
      authorId: 'system',
      authorName: 'Sistem',
      authorAvatar: '⚙️',
      isBot: true,
      isSystem: true,
      content: `\`/${event.commandName}\` komutu için aktif bir akış bulunamadı. Karakter ekranından kartuş takabilir veya Büyü Masası’nda yeni bir tetikleyici ekleyebilirsin.`,
    });
  }

  await sleep(300);
  cb.onClearPulse();
}
