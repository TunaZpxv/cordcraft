import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  Play,
  ShieldCheck,
  Square,
  Terminal,
  Trash2,
} from 'lucide-react';
import {
  deleteBotTokenNative,
  hasBotTokenNative,
  isTauriEnvironment,
  saveBotTokenNative,
} from '../engine/bridge';
import { useAppStore } from '../store/useAppStore';

export function DeployView() {
  const blueprint = useAppStore((s) => s.blueprint);
  const botStatus = useAppStore((s) => s.botStatus);
  const botTag = useAppStore((s) => s.botTag);
  const logs = useAppStore((s) => s.logs);
  const startRealBot = useAppStore((s) => s.startRealBot);
  const stopRealBot = useAppStore((s) => s.stopRealBot);
  const addLog = useAppStore((s) => s.addLog);

  const [tokenInput, setTokenInput] = useState('');
  const [hasToken, setHasToken] = useState(false);
  const [clientId, setClientId] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    hasBotTokenNative().then(setHasToken).catch(() => {});
  }, []);

  const analysis = useMemo(() => {
    let needsMessageContent = false;
    let needsMembersIntent = false;
    let permBits = 2048n + 16384n;
    const permLabels = ['Mesaj Gönderme', 'Zengin Kart (Embed)'];

    const addPerm = (bit: bigint, label: string) => {
      permBits |= bit;
      if (!permLabels.includes(label)) permLabels.push(label);
    };

    for (const flow of blueprint.flows) {
      if (!flow.enabled) continue;
      for (const node of flow.nodes) {
        const t = node.data.typeId;
        if (
          t === 'trigger.message_contains' ||
          t === 'trigger.bot_mentioned' ||
          t === 'logic.profanity_filter'
        ) {
          needsMessageContent = true;
        }
        if (t === 'trigger.member_join' || t === 'trigger.member_leave') {
          needsMembersIntent = true;
        }
        if (t === 'action.assign_role' || t === 'action.remove_role') {
          addPerm(268435456n, 'Rolleri Yönet');
        }
        if (t === 'action.timeout_member') {
          addPerm(1099511627776n, 'Üyeleri Sustur');
        }
        if (t === 'action.kick_member') {
          addPerm(2n, 'Üyeleri At');
        }
        if (t === 'action.ban_member') {
          addPerm(4n, 'Üyeleri Yasakla');
        }
        if (t === 'action.purge_messages') {
          addPerm(8192n, 'Mesajları Yönet');
        }
        if (t === 'action.create_ticket' || t === 'action.create_voice_room') {
          addPerm(16n, 'Kanalları Yönet');
        }
        if (t === 'action.create_thread') {
          addPerm(34359738368n, 'Alt Başlık Oluştur');
        }
        if (t === 'action.add_reaction') {
          addPerm(64n, 'Tepki Ekle');
        }
      }
    }

    const cleanId = clientId.trim() || 'BOT_APPLICATION_ID';
    const inviteUrl = `https://discord.com/oauth2/authorize?client_id=${cleanId}&permissions=${permBits.toString()}&scope=bot%20applications.commands`;

    return { needsMessageContent, needsMembersIntent, permLabels, inviteUrl };
  }, [blueprint]);

  const handleSaveToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    await saveBotTokenNative(tokenInput.trim());
    setTokenInput('');
    setHasToken(true);
    addLog('success', 'Discord Bot Token macOS Keychain kasasına şifreli kaydedildi.');
  };

  const handleDeleteToken = async () => {
    await deleteBotTokenNative();
    setHasToken(false);
    addLog('warn', 'Kayıtlı Discord Bot Token silindi.');
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(blueprint, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${blueprint.character.name.toLowerCase().replace(/\s+/g, '-')}.cordcraft.json`;
    a.click();
    URL.revokeObjectURL(url);
    addLog('info', 'Bot şablonu (.cordcraft.json) dışa aktarıldı.');
  };

  const isRunning = botStatus === 'running' || botStatus === 'starting';

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#30D158]/15 border border-[#30D158]/30 text-[#30D158] text-[11px] font-medium mb-2">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Bot Doğum Odası • Sıfır Terminal</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Gerçek Discord’a Bağla ve Yayınla
            </h1>
            <p className="text-[13.5px] text-white/60 mt-1">
              Token ve AI anahtarların yalnızca macOS Keychain kasasında şifreli tutulur.
            </p>
          </div>

          <button
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[12.5px] font-medium text-white transition cursor-pointer shrink-0"
          >
            <Download className="w-4 h-4 text-[#64D2FF]" />
            <span>Şablonu Dışa Aktar (.json)</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            <div className="apple-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[14.5px] font-semibold text-white">
                  1. Discord Developer Portal Ayarları
                </h2>
                <a
                  href="https://discord.com/developers/applications"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[12px] text-[#64D2FF] hover:underline"
                >
                  <span>Portal’ı Aç</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div
                  className={`p-3 rounded-xl border ${
                    analysis.needsMessageContent
                      ? 'bg-[#FF9F0A]/10 border-[#FF9F0A]/40'
                      : 'bg-white/[0.03] border-white/[0.06]'
                  }`}
                >
                  <div className="text-[12.5px] font-semibold text-white">Message Content Intent</div>
                  <div className="text-[11px] text-white/60 mt-0.5">
                    {analysis.needsMessageContent ? '⚠️ Akışların için GEREKLİ' : 'Opsiyonel'}
                  </div>
                </div>

                <div
                  className={`p-3 rounded-xl border ${
                    analysis.needsMembersIntent
                      ? 'bg-[#FF9F0A]/10 border-[#FF9F0A]/40'
                      : 'bg-white/[0.03] border-white/[0.06]'
                  }`}
                >
                  <div className="text-[12.5px] font-semibold text-white">Server Members Intent</div>
                  <div className="text-[11px] text-white/60 mt-0.5">
                    {analysis.needsMembersIntent ? '⚠️ Üye Katılımı/Ayrılma için GEREKLİ' : 'Opsiyonel'}
                  </div>
                </div>
              </div>
            </div>

            <div className="apple-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-[#0A84FF]" />
                  <h2 className="text-[14.5px] font-semibold text-white">
                    2. Bot Token (macOS Keychain Kasası)
                  </h2>
                </div>
                {hasToken && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#30D158]/15 border border-[#30D158]/35 text-[#30D158] text-[11px] font-medium">
                    Kasada Kayıtlı ✓
                  </span>
                )}
              </div>

              <form onSubmit={handleSaveToken} className="flex gap-2">
                <input
                  type="password"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder={hasToken ? 'Yeni token girerek güncelle...' : 'Discord Bot Token’ını yapıştır...'}
                  className="flex-1 px-3.5 py-2 rounded-xl bg-black/35 border border-white/10 text-[12.5px] text-white focus:outline-none focus:border-[#0A84FF]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0A84FF] hover:brightness-110 text-white text-[12.5px] font-semibold transition cursor-pointer"
                >
                  Kasaya Kaydet
                </button>
                {hasToken && (
                  <button
                    type="button"
                    onClick={handleDeleteToken}
                    className="p-2 rounded-xl bg-[#FF453A]/15 hover:bg-[#FF453A]/25 text-[#FF6961] transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </form>
            </div>

            <div className="apple-card rounded-2xl p-5 space-y-3">
              <h2 className="text-[14.5px] font-semibold text-white">
                3. Otomatik Sunucu Davet Linki (En Az Yetki)
              </h2>
              <p className="text-[12px] text-white/60">
                Gereken izinler: <span className="text-white/90 font-medium">{analysis.permLabels.join(', ')}</span>
              </p>

              <input
                type="text"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                placeholder="Application ID (General Information sayfasından kopyala)"
                className="w-full px-3.5 py-2 rounded-xl bg-black/35 border border-white/10 text-[12.5px] text-white focus:outline-none focus:border-[#0A84FF]"
              />

              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-black/40 border border-white/[0.07]">
                <code className="flex-1 text-[11px] text-[#64D2FF] truncate">{analysis.inviteUrl}</code>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(analysis.inviteUrl);
                    setCopiedUrl(true);
                    setTimeout(() => setCopiedUrl(false), 1800);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] text-white flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedUrl ? <Check className="w-3 h-3 text-[#30D158]" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedUrl ? 'Kopyalandı' : 'Kopyala'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="apple-card rounded-2xl p-5 space-y-4">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-white/45 font-medium">
                  Yerel Bot Motoru
                </div>
                <div className="text-[15px] font-semibold text-white mt-0.5">
                  {botStatus === 'running'
                    ? `🟢 Çevrimiçi (${botTag ?? blueprint.character.name})`
                    : botStatus === 'starting'
                    ? '🟡 Discord’a Bağlanıyor...'
                    : '⚪ Beklemede'}
                </div>
              </div>

              {!isTauriEnvironment() && (
                <div className="p-3 rounded-xl bg-[#0A84FF]/10 border border-[#0A84FF]/30 text-[11.5px] text-[#64D2FF]">
                  Gerçek Discord bağlantısı için <code className="font-mono">CordCraft.app</code> kullanın.
                </div>
              )}

              <button
                onClick={() => (isRunning ? stopRealBot() : startRealBot())}
                className={`w-full py-2.5 rounded-xl font-semibold text-[13.5px] flex items-center justify-center gap-2 transition cursor-pointer ${
                  isRunning
                    ? 'bg-[#FF453A]/20 border border-[#FF453A]/40 text-[#FF6961] hover:bg-[#FF453A]/30'
                    : 'bg-[#30D158] text-[#041a09] hover:brightness-110 shadow-lg shadow-[#30D158]/20'
                }`}
              >
                {isRunning ? (
                  <>
                    <Square className="w-4 h-4 fill-current" />
                    <span>Botu Durdur</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Gerçek Botu Başlat</span>
                  </>
                )}
              </button>
            </div>

            <div className="apple-card rounded-2xl p-4 flex-1 flex flex-col min-h-[260px]">
              <div className="flex items-center gap-2 pb-2.5 border-b border-white/[0.07]">
                <Terminal className="w-4 h-4 text-white/60" />
                <span className="text-[12.5px] font-semibold text-white">Canlı Olay Günlüğü</span>
              </div>

              <div className="flex-1 overflow-y-auto pt-2.5 space-y-1.5 font-mono text-[11px] max-h-[340px]">
                {logs.map((l) => (
                  <div key={l.id} className="flex items-start gap-2 leading-relaxed">
                    <span className="text-white/30 shrink-0">{l.timestamp}</span>
                    <span
                      className={
                        l.level === 'error'
                          ? 'text-[#FF6961]'
                          : l.level === 'warn'
                          ? 'text-[#FF9F0A]'
                          : l.level === 'success'
                          ? 'text-[#30D158]'
                          : 'text-white/75'
                      }
                    >
                      {l.message}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
