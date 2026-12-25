import { Handle, Position, type NodeProps } from '@xyflow/react';
import { DECK_META, getCatalogEntry } from '../engine/catalog';
import type { FlowNodeData } from '../engine/schema';
import { useAppStore } from '../store/useAppStore';

function summarizeConfig(typeId: string, config: Record<string, unknown>): string {
  switch (typeId) {
    case 'trigger.slash_command':
      return `Komut: /${String(config.commandName ?? 'komut')}`;
    case 'trigger.button_click':
      return `Buton ID: ${String(config.buttonId ?? 'btn')}`;
    case 'trigger.select_menu':
      return `Menü ID: ${String(config.menuId ?? 'menu')}`;
    case 'trigger.modal_submit':
      return `Form ID: ${String(config.modalId ?? 'modal')}`;
    case 'trigger.reaction_add':
      return `Emoji: ${String(config.emoji ?? '⭐')}`;
    case 'trigger.voice_join':
      return `Ses Kanalı: ${String(config.channelName ?? 'Lobi')}`;
    case 'trigger.schedule':
      return `Her ${Number(config.intervalMinutes ?? 60)} dk`;
    case 'trigger.message_contains':
      return config.keyword ? `Kelime: "${String(config.keyword)}"` : 'Tüm mesajları dinler';
    case 'logic.check_role':
    case 'action.assign_role':
    case 'action.remove_role':
      return `Rol: ${String(config.roleName ?? 'Oyuncu')}`;
    case 'logic.check_channel':
      return `Kanal: #${String(config.channelName ?? 'genel')}`;
    case 'logic.check_level':
      return `Min Seviye: ${Number(config.minLevel ?? 3)}`;
    case 'logic.random_chance':
      return `İhtimal: %${Number(config.percent ?? 50)}`;
    case 'logic.cooldown':
    case 'logic.delay':
      return `Süre: ${Number(config.seconds ?? 5)} saniye`;
    case 'logic.profanity_filter':
      return `Filtre: ${String(config.bannedWords ?? '')}`;
    case 'memory.add_xp':
      return `+${Number(config.amount ?? 25)} XP ekle`;
    case 'memory.economy_add':
      return `${Number(config.amount ?? 100)} Altın`;
    case 'memory.economy_check':
      return `Gereken: ${Number(config.requiredCoins ?? 100)} Altın`;
    case 'memory.set_variable':
      return `${String(config.key ?? 'var')} = ${String(config.value ?? '')}`;
    case 'action.send_embed':
      return `Başlık: "${String(config.title ?? 'Kart')}"`;
    case 'action.reply_text':
    case 'action.send_dm':
      return `"${String(config.text ?? '').slice(0, 42)}..."`;
    case 'action.add_reaction':
      return `Emoji: ${String(config.emoji ?? '✨')}`;
    case 'action.create_ticket':
      return `Önek: #${String(config.prefix ?? 'bilet')}-üye`;
    case 'action.create_poll':
      return `Soru: ${String(config.question ?? 'Anket')}`;
    case 'action.create_thread':
      return `Başlık: ${String(config.threadName ?? 'Tartışma')}`;
    case 'action.timeout_member':
      return `${Number(config.minutes ?? 5)} dakika sustur`;
    case 'action.purge_messages':
      return `Son ${Number(config.count ?? 10)} mesajı sil`;
    case 'action.webhook_http':
      return `${String(config.method ?? 'POST')} ${String(config.url ?? '').slice(0, 28)}`;
    case 'ai.agent_reply':
      return config.useMcp ? 'AI + MCP Araçları Aktif' : 'Sadece AI Sohbet';
    case 'ai.mcp_tool':
      return `Araç: ${String(config.toolName || 'Seçilmedi')}`;
    default:
      return '';
  }
}

export function GameCardNode({ id, data, selected }: NodeProps) {
  const nodeData = data as FlowNodeData;
  const catalog = getCatalogEntry(nodeData.typeId);
  const deck = DECK_META[catalog.deck];
  const pulsingNodeIds = useAppStore((s) => s.pulsingNodeIds);
  const isPulsing = pulsingNodeIds.includes(id);

  const summary = summarizeConfig(nodeData.typeId, nodeData.config ?? {});

  return (
    <div
      className={`w-[252px] rounded-2xl transition-all duration-200 apple-glass-elevated ${
        isPulsing
          ? 'node-pulsing scale-[1.03]'
          : selected
          ? 'ring-2 ring-[#0A84FF] shadow-[0_12px_36px_rgba(10,132,255,0.28)]'
          : 'hover:border-white/25'
      }`}
    >
      {catalog.hasInput && (
        <Handle
          type="target"
          position={Position.Left}
          id="exec"
          className="!w-3.5 !h-3.5 !bg-[#1c1c22] !border-2 !border-[#64D2FF] hover:!scale-125 transition-transform"
        />
      )}

      <div
        className="px-3.5 py-2.5 rounded-t-2xl flex items-center justify-between border-b border-white/[0.07]"
        style={{ background: deck.bgTint }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-base leading-none shrink-0">{catalog.emoji}</span>
          <span className="text-[12.5px] font-semibold text-white truncate">
            {nodeData.label || catalog.title}
          </span>
        </div>
        <span
          className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0"
          style={{
            color: deck.color,
            background: 'rgba(0,0,0,0.35)',
            border: `1px solid ${deck.borderTint}`,
          }}
        >
          {deck.badgeText}
        </span>
      </div>

      <div className="px-3.5 py-2.5 space-y-2">
        <p className="text-[11.5px] text-white/60 leading-snug">{catalog.shortDesc}</p>
        {summary && (
          <div className="px-2.5 py-1.5 rounded-lg bg-black/35 border border-white/[0.06] text-[11.5px] text-white/90 font-medium truncate">
            {summary}
          </div>
        )}
      </div>

      {catalog.outputs.length === 1 && (
        <Handle
          type="source"
          position={Position.Right}
          id={catalog.outputs[0].id}
          style={{ borderColor: catalog.outputs[0].color }}
          className="!w-3.5 !h-3.5 !bg-[#1c1c22] !border-2 hover:!scale-125 transition-transform"
        />
      )}

      {catalog.outputs.length > 1 && (
        <div className="px-3.5 pb-2.5 pt-1 flex flex-col gap-1.5 border-t border-white/[0.06]">
          {catalog.outputs.map((out) => (
            <div key={out.id} className="relative flex items-center justify-end pr-2 h-5">
              <span className="text-[10.5px] font-medium" style={{ color: out.color }}>
                {out.label}
              </span>
              <Handle
                type="source"
                position={Position.Right}
                id={out.id}
                style={{ borderColor: out.color, right: -15 }}
                className="!w-3.5 !h-3.5 !bg-[#1c1c22] !border-2 hover:!scale-125 transition-transform"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
