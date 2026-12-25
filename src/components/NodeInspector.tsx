import { Plus, Trash2, X } from 'lucide-react';
import { DECK_META, getCatalogEntry } from '../engine/catalog';
import type { BotFlowNode, MockButton } from '../engine/schema';
import { useAppStore } from '../store/useAppStore';

const EMBED_COLORS = ['#0A84FF', '#30D158', '#FF9F0A', '#BF5AF2', '#FF453A', '#64D2FF'];

export function NodeInspector({ node }: { node: BotFlowNode }) {
  const updateNodeConfig = useAppStore((s) => s.updateNodeConfig);
  const deleteNode = useAppStore((s) => s.deleteNode);
  const setSelectedNodeId = useAppStore((s) => s.setSelectedNodeId);
  const aiProviders = useAppStore((s) => s.blueprint.aiProviders);
  const mcpServers = useAppStore((s) => s.blueprint.mcpServers);

  const catalog = getCatalogEntry(node.data.typeId);
  const deck = DECK_META[catalog.deck];
  const cfg = node.data.config;
  const t = node.data.typeId;

  const buttons: MockButton[] = Array.isArray(cfg.buttons) ? (cfg.buttons as MockButton[]) : [];

  const updateButton = (idx: number, patch: Partial<MockButton>) => {
    const next = buttons.map((b, i) => (i === idx ? { ...b, ...patch } : b));
    updateNodeConfig(node.id, { buttons: next });
  };

  const addButton = () => {
    const next: MockButton[] = [
      ...buttons,
      { id: `btn_${Date.now().toString(36).slice(-4)}`, label: '✨ Yeni Buton', style: 'primary' },
    ];
    updateNodeConfig(node.id, { buttons: next });
  };

  const removeButton = (idx: number) => {
    updateNodeConfig(node.id, { buttons: buttons.filter((_, i) => i !== idx) });
  };

  const renderField = (label: string, key: string, type: 'text' | 'number' | 'textarea' = 'text') => (
    <div key={key}>
      <label className="text-[11px] text-white/50 font-medium">{label}</label>
      {type === 'textarea' ? (
        <textarea
          rows={3}
          value={String(cfg[key] ?? '')}
          onChange={(e) => updateNodeConfig(node.id, { [key]: e.target.value })}
          className="w-full mt-1 px-3 py-1.5 rounded-xl bg-black/35 border border-white/10 text-[12.5px] text-white focus:outline-none focus:border-[#0A84FF]"
        />
      ) : (
        <input
          type={type}
          value={type === 'number' ? Number(cfg[key] ?? 0) : String(cfg[key] ?? '')}
          onChange={(e) =>
            updateNodeConfig(node.id, {
              [key]: type === 'number' ? Number(e.target.value) : e.target.value,
            })
          }
          className="w-full mt-1 px-3 py-1.5 rounded-xl bg-black/35 border border-white/10 text-[12.5px] text-white focus:outline-none focus:border-[#0A84FF]"
        />
      )}
    </div>
  );

  return (
    <aside className="w-[310px] shrink-0 apple-glass-elevated rounded-2xl p-4 flex flex-col gap-4 max-h-full overflow-y-auto z-20">
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/[0.08]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="w-8 h-8 rounded-xl flex items-center justify-center text-base shrink-0"
            style={{ background: deck.bgTint, border: `1px solid ${deck.borderTint}` }}
          >
            {catalog.emoji}
          </span>
          <div className="min-w-0">
            <div className="text-[10.5px] font-semibold uppercase" style={{ color: deck.color }}>
              {deck.badgeText}
            </div>
            <div className="text-[13.5px] font-semibold text-white truncate">
              {catalog.title}
            </div>
          </div>
        </div>
        <button
          onClick={() => setSelectedNodeId(null)}
          className="p-1 rounded-lg text-white/45 hover:text-white hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div>
        <label className="text-[11px] text-white/50 font-medium">Kart Başlığı</label>
        <input
          type="text"
          value={node.data.label}
          onChange={(e) => updateNodeConfig(node.id, {}, e.target.value)}
          className="w-full mt-1 px-3 py-1.5 rounded-xl bg-black/35 border border-white/10 text-[12.5px] text-white focus:outline-none focus:border-[#0A84FF]"
        />
      </div>

      {/* Triggers */}
      {t === 'trigger.slash_command' && (
        <div className="space-y-3">
          {renderField('Komut Adı (/ olmadan)', 'commandName')}
          {renderField('Komut Açıklaması', 'description')}
        </div>
      )}
      {t === 'trigger.button_click' && renderField('Dinlenecek Buton ID', 'buttonId')}
      {t === 'trigger.select_menu' && (
        <div className="space-y-3">
          {renderField('Menü ID', 'menuId')}
          {renderField('Seçilen Değer (Opsiyonel)', 'selectedValue')}
        </div>
      )}
      {t === 'trigger.modal_submit' && renderField('Form (Modal) ID', 'modalId')}
      {t === 'trigger.reaction_add' && renderField('Dinlenecek Emoji', 'emoji')}
      {t === 'trigger.voice_join' && renderField('Ses Kanalı Adı (Boş = hepsi)', 'channelName')}
      {t === 'trigger.schedule' && renderField('Çalışma Aralığı (Dakika)', 'intervalMinutes', 'number')}
      {t === 'trigger.message_contains' && renderField('Aranacak Kelime (Boş = tüm mesajlar)', 'keyword')}

      {/* Logic */}
      {(t === 'logic.check_role' || t === 'action.assign_role' || t === 'action.remove_role') &&
        renderField('Discord Rol Adı', 'roleName')}
      {t === 'logic.check_channel' && renderField('Kanal Adı', 'channelName')}
      {t === 'logic.check_level' && renderField('Minimum Seviye', 'minLevel', 'number')}
      {t === 'logic.random_chance' && (
        <div>
          <div className="flex justify-between text-[11px] text-white/60">
            <span>Kazanma İhtimali</span>
            <span className="font-semibold text-[#0A84FF]">%{Number(cfg.percent ?? 50)}</span>
          </div>
          <input
            type="range"
            min={5}
            max={95}
            step={5}
            value={Number(cfg.percent ?? 50)}
            onChange={(e) => updateNodeConfig(node.id, { percent: Number(e.target.value) })}
            className="w-full mt-2 accent-[#0A84FF]"
          />
        </div>
      )}
      {(t === 'logic.cooldown' || t === 'logic.delay') &&
        renderField('Süre (Saniye)', 'seconds', 'number')}
      {t === 'logic.profanity_filter' &&
        renderField('Yasaklı Kelimeler (Virgülle ayır)', 'bannedWords', 'textarea')}

      {/* Memory / Economy */}
      {(t === 'memory.add_xp' || t === 'memory.economy_add') &&
        renderField('Miktar', 'amount', 'number')}
      {t === 'memory.economy_check' && renderField('Gereken Altın', 'requiredCoins', 'number')}
      {t === 'memory.leaderboard' && renderField('Tablo Başlığı', 'title')}
      {t === 'memory.set_variable' && (
        <div className="space-y-3">
          {renderField('Değişken Adı', 'key')}
          {renderField('Değer ({user}, {xp}, {coins})', 'value')}
        </div>
      )}

      {/* Actions */}
      {(t === 'action.reply_text' || t === 'action.send_dm') &&
        renderField('Mesaj Metni ({user}, {xp}, {level}, {coins})', 'text', 'textarea')}
      {t === 'action.add_reaction' && renderField('Emoji', 'emoji')}
      {t === 'action.create_thread' && renderField('Alt Başlık Adı', 'threadName')}
      {t === 'action.create_ticket' && (
        <div className="space-y-3">
          {renderField('Kanal Öneki (ör: bilet)', 'prefix')}
          {renderField('Karşılama Mesajı', 'welcomeText', 'textarea')}
        </div>
      )}
      {t === 'action.create_poll' && (
        <div className="space-y-3">
          {renderField('Anket Sorusu', 'question')}
          {renderField('Seçenekler (Virgülle ayır)', 'options', 'textarea')}
        </div>
      )}
      {t === 'action.show_modal' && (
        <div className="space-y-3">
          {renderField('Form ID', 'modalId')}
          {renderField('Pencere Başlığı', 'title')}
          {renderField('Soru Etiketi', 'fieldLabel')}
        </div>
      )}
      {t === 'action.timeout_member' && (
        <div className="space-y-3">
          {renderField('Susturma Süresi (Dakika)', 'minutes', 'number')}
          {renderField('Sebep', 'reason')}
        </div>
      )}
      {(t === 'action.kick_member' || t === 'action.ban_member') && renderField('Sebep', 'reason')}
      {t === 'action.purge_messages' && renderField('Silinecek Mesaj Sayısı', 'count', 'number')}
      {t === 'action.create_voice_room' && renderField('Ses Odası Adı', 'roomName')}
      {t === 'action.webhook_http' && (
        <div className="space-y-3">
          {renderField('Webhook / API URL', 'url')}
          {renderField('HTTP Metodu (POST / GET)', 'method')}
        </div>
      )}

      {/* AI & MCP */}
      {(t === 'ai.agent_reply' || t === 'ai.summarize' || t === 'ai.classifier') && (
        <div className="space-y-3">
          <div>
            <label className="text-[11px] text-white/50 font-medium">Yapay Zeka Sağlayıcısı</label>
            <select
              value={String(cfg.providerId ?? 'default')}
              onChange={(e) => updateNodeConfig(node.id, { providerId: e.target.value })}
              className="w-full mt-1 px-3 py-1.5 rounded-xl bg-black/35 border border-white/10 text-[12.5px] text-white"
            >
              <option value="default">Varsayılan AI Sağlayıcısı</option>
              {aiProviders.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.model})
                </option>
              ))}
            </select>
          </div>
          {t === 'ai.agent_reply' && (
            <>
              {renderField('Sistem Talimatı (Kişilik)', 'systemPrompt', 'textarea')}
              <label className="flex items-center gap-2 text-[12px] text-white/85 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(cfg.useMcp)}
                  onChange={(e) => updateNodeConfig(node.id, { useMcp: e.target.checked })}
                  className="accent-[#BF5AF2]"
                />
                <span>Aktif MCP Kartuşlarını Kullan</span>
              </label>
            </>
          )}
        </div>
      )}

      {t === 'ai.mcp_tool' && (
        <div className="space-y-3">
          <div>
            <label className="text-[11px] text-white/50 font-medium">MCP Sunucusu</label>
            <select
              value={String(cfg.mcpServerId ?? '')}
              onChange={(e) => updateNodeConfig(node.id, { mcpServerId: e.target.value })}
              className="w-full mt-1 px-3 py-1.5 rounded-xl bg-black/35 border border-white/10 text-[12.5px] text-white"
            >
              <option value="">Seçiniz...</option>
              {mcpServers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.emoji} {m.name}
                </option>
              ))}
            </select>
          </div>
          {renderField('Araç Adı (Tool Name)', 'toolName')}
        </div>
      )}

      {/* WYSIWYG Embed & Button Studio */}
      {t === 'action.send_embed' && (
        <div className="space-y-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#30D158]">
            Görsel Discord Kartı (Embed)
          </div>
          <div
            className="p-3 rounded-xl bg-[#2b2d31] border-l-4 space-y-1.5"
            style={{ borderLeftColor: String(cfg.color ?? '#0A84FF') }}
          >
            <div className="text-[12.5px] font-semibold text-white">
              {String(cfg.title ?? 'Başlık')}
            </div>
            <div className="text-[11.5px] text-white/75 leading-snug">
              {String(cfg.description ?? 'Açıklama')}
            </div>
            {buttons.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1.5">
                {buttons.map((b, i) => (
                  <span
                    key={i}
                    className="px-2 py-1 rounded text-[10.5px] font-medium bg-[#5865F2] text-white"
                  >
                    {b.label}
                  </span>
                ))}
              </div>
            )}
          </div>

          {renderField('Kart Başlığı', 'title')}
          {renderField('Açıklama', 'description', 'textarea')}

          <div>
            <label className="text-[11px] text-white/50 font-medium">Şerit Rengi</label>
            <div className="flex items-center gap-2 mt-1.5">
              {EMBED_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => updateNodeConfig(node.id, { color: c })}
                  className={`w-6 h-6 rounded-full cursor-pointer transition ${
                    cfg.color === c ? 'ring-2 ring-white scale-110' : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-white/50 font-medium">Etkileşimli Butonlar</span>
              <button
                onClick={addButton}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64D2FF] hover:text-white cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Ekle
              </button>
            </div>
            {buttons.map((btn, idx) => (
              <div
                key={idx}
                className="p-2 rounded-xl bg-black/30 border border-white/[0.07] space-y-1.5"
              >
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={btn.label}
                    onChange={(e) => updateButton(idx, { label: e.target.value })}
                    placeholder="Buton yazısı"
                    className="flex-1 px-2 py-1 rounded-lg bg-black/40 border border-white/10 text-[11.5px] text-white"
                  />
                  <button
                    onClick={() => removeButton(idx)}
                    className="p-1 text-white/40 hover:text-[#FF453A] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={btn.id}
                  onChange={(e) => updateButton(idx, { id: e.target.value })}
                  placeholder="Buton ID (örn: btn_oyuncu)"
                  className="w-full px-2 py-1 rounded-lg bg-black/40 border border-white/10 text-[11px] text-white/70 font-mono"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="pt-3 mt-auto border-t border-white/[0.08]">
        <button
          onClick={() => deleteNode(node.id)}
          className="w-full py-2 rounded-xl bg-[#FF453A]/15 hover:bg-[#FF453A]/25 border border-[#FF453A]/30 text-[#FF6961] text-[12px] font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Kartı Sahneden Sil</span>
        </button>
      </div>
    </aside>
  );
}
