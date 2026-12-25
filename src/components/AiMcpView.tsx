import { useEffect, useState } from 'react';
import {
  Bot,
  Check,
  Copy,
  Download,
  KeyRound,
  Plug,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { callAiProvider } from '../engine/aiService';
import {
  deleteSecretNative,
  hasSecretNative,
  importClaudeMcpsNative,
  saveSecretNative,
} from '../engine/bridge';
import type { AiProviderConfig, AiProviderKind, McpGuardrail, McpServerConfig } from '../engine/schema';
import { useAppStore } from '../store/useAppStore';

const PROVIDER_TEMPLATES: {
  kind: AiProviderKind;
  label: string;
  defaultModel: string;
  defaultBaseUrl: string;
  needsKey: boolean;
}[] = [
  { kind: 'ollama', label: 'Ollama (Yerel Ücretsiz)', defaultModel: 'qwen2.5:7b', defaultBaseUrl: 'http://127.0.0.1:11434', needsKey: false },
  { kind: 'openai', label: 'OpenAI (GPT)', defaultModel: 'gpt-4o-mini', defaultBaseUrl: 'https://api.openai.com/v1', needsKey: true },
  { kind: 'anthropic', label: 'Anthropic (Claude)', defaultModel: 'claude-3-7-sonnet-latest', defaultBaseUrl: 'https://api.anthropic.com/v1', needsKey: true },
  { kind: 'gemini', label: 'Google Gemini', defaultModel: 'gemini-2.5-flash', defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta', needsKey: true },
  { kind: 'openrouter', label: 'OpenRouter', defaultModel: 'anthropic/claude-3.5-sonnet', defaultBaseUrl: 'https://openrouter.ai/api/v1', needsKey: true },
  { kind: 'groq', label: 'Groq (Hızlı)', defaultModel: 'llama-3.3-70b-versatile', defaultBaseUrl: 'https://api.groq.com/openai/v1', needsKey: true },
  { kind: 'custom', label: 'Özel OpenAI-Uyumlu (LM Studio vb.)', defaultModel: 'local-model', defaultBaseUrl: 'http://127.0.0.1:1234/v1', needsKey: false },
];

export function AiMcpView() {
  const aiProviders = useAppStore((s) => s.blueprint.aiProviders);
  const mcpServers = useAppStore((s) => s.blueprint.mcpServers);
  const addAiProvider = useAppStore((s) => s.addAiProvider);
  const updateAiProvider = useAppStore((s) => s.updateAiProvider);
  const removeAiProvider = useAppStore((s) => s.removeAiProvider);
  const setDefaultAiProvider = useAppStore((s) => s.setDefaultAiProvider);
  const upsertMcpServer = useAppStore((s) => s.upsertMcpServer);
  const removeMcpServer = useAppStore((s) => s.removeMcpServer);
  const importMcpServers = useAppStore((s) => s.importMcpServers);
  const addLog = useAppStore((s) => s.addLog);

  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});
  const [keyInputs, setKeyInputs] = useState<Record<string, string>>({});
  const [testResults, setTestResults] = useState<Record<string, string>>({});

  // Add AI form
  const [showAddAi, setShowAddAi] = useState(false);
  const [newKind, setNewKind] = useState<AiProviderKind>('openrouter');
  const [newName, setNewName] = useState('');
  const [newModel, setNewModel] = useState('anthropic/claude-3.5-sonnet');
  const [newBaseUrl, setNewBaseUrl] = useState('https://openrouter.ai/api/v1');

  // Add MCP form
  const [showAddMcp, setShowAddMcp] = useState(false);
  const [mcpName, setMcpName] = useState('');
  const [mcpTransport, setMcpTransport] = useState<'stdio' | 'http'>('stdio');
  const [mcpCommand, setMcpCommand] = useState('npx');
  const [mcpArgs, setMcpArgs] = useState('-y @modelcontextprotocol/server-everything');
  const [mcpUrl, setMcpUrl] = useState('');
  const [mcpGuardrail, setMcpGuardrail] = useState<McpGuardrail>('auto_run');

  const [copiedMcpConfig, setCopiedMcpConfig] = useState(false);

  useEffect(() => {
    aiProviders.forEach((p) => {
      if (p.secretKeyName) {
        hasSecretNative(p.secretKeyName).then((ok) =>
          setSavedKeys((prev) => ({ ...prev, [p.id]: ok }))
        );
      }
    });
  }, [aiProviders]);

  const handleSaveProviderKey = async (p: AiProviderConfig) => {
    const val = (keyInputs[p.id] ?? '').trim();
    if (!val) return;
    const keyName = p.secretKeyName || `ai_key_${p.id}`;
    await saveSecretNative(keyName, val);
    updateAiProvider(p.id, { secretKeyName: keyName, enabled: true });
    setKeyInputs((prev) => ({ ...prev, [p.id]: '' }));
    setSavedKeys((prev) => ({ ...prev, [p.id]: true }));
    addLog('success', `${p.name} API anahtarı macOS Keychain’e kaydedildi.`);
  };

  const handleTestProvider = async (p: AiProviderConfig) => {
    setTestResults((prev) => ({ ...prev, [p.id]: 'Test ediliyor...' }));
    try {
      const reply = await callAiProvider(p, [
        { role: 'user', content: 'Sadece "Bağlantı başarılı!" yaz.' },
      ]);
      setTestResults((prev) => ({ ...prev, [p.id]: `✅ ${reply.slice(0, 60)}` }));
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setTestResults((prev) => ({ ...prev, [p.id]: `❌ ${msg.slice(0, 80)}` }));
    }
  };

  const handleCreateProvider = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `ai_${Date.now().toString(36)}`;
    const tpl = PROVIDER_TEMPLATES.find((t) => t.kind === newKind)!;
    addAiProvider({
      id,
      name: newName.trim() || tpl.label,
      kind: newKind,
      model: newModel.trim() || tpl.defaultModel,
      baseUrl: newBaseUrl.trim() || tpl.defaultBaseUrl,
      enabled: true,
      isDefault: aiProviders.length === 0,
      secretKeyName: tpl.needsKey || newKind === 'custom' ? `ai_key_${id}` : undefined,
    });
    setShowAddAi(false);
    setNewName('');
  };

  const handleCreateMcp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mcpName.trim()) return;
    const srv: McpServerConfig = {
      id: `mcp_${Date.now().toString(36)}`,
      name: mcpName.trim(),
      description: mcpTransport === 'stdio' ? `${mcpCommand} ${mcpArgs}` : mcpUrl,
      emoji: '🔌',
      transport: mcpTransport,
      command: mcpTransport === 'stdio' ? mcpCommand.trim() : undefined,
      args: mcpTransport === 'stdio' ? mcpArgs.trim().split(/\s+/).filter(Boolean) : undefined,
      url: mcpTransport === 'http' ? mcpUrl.trim() : undefined,
      guardrail: mcpGuardrail,
      enabled: true,
    };
    upsertMcpServer(srv);
    setShowAddMcp(false);
    setMcpName('');
  };

  const handleImportClaude = async () => {
    const imported = await importClaudeMcpsNative();
    if (imported.length === 0) {
      addLog('warn', 'Mac’te Claude Desktop MCP ayarı bulunamadı veya boş.');
      return;
    }
    importMcpServers(imported);
    addLog('success', `${imported.length} adet MCP kartuşu Claude Desktop’tan içe aktarıldı!`);
  };

  const externalMcpSnippet = JSON.stringify(
    {
      mcpServers: {
        cordcraft: {
          command: 'node',
          args: ['/path/to/cordcraft/bot-runner/mcp-server.mjs'],
        },
      },
    },
    null,
    2
  );

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#BF5AF2]/15 border border-[#BF5AF2]/35 text-[#E0AAFF] text-[11px] font-medium mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Faz 2 • Çoklu AI & Çift Yönlü MCP Merkezi</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Yapay Zeka Sağlayıcıları & MCP Kartuşları
          </h1>
          <p className="text-[13.5px] text-white/60 mt-1">
            İstediğin tüm AI modellerini (OpenAI, Claude, Gemini, Ollama, OpenRouter, Groq, Özel URL) ekle ve botuna MCP süper güçleri bağla.
          </p>
        </div>

        {/* SECTION 1: AI PROVIDERS */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#0A84FF]" />
              <h2 className="text-[16px] font-semibold text-white">1. Yapay Zeka Sağlayıcıları</h2>
            </div>
            <button
              onClick={() => setShowAddAi((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0A84FF] hover:brightness-110 text-white text-[12px] font-semibold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Yeni AI Ekle</span>
            </button>
          </div>

          {showAddAi && (
            <form onSubmit={handleCreateProvider} className="apple-card rounded-2xl p-4 space-y-3 border border-[#0A84FF]/40">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] text-white/50">Sağlayıcı Türü</label>
                  <select
                    value={newKind}
                    onChange={(e) => {
                      const k = e.target.value as AiProviderKind;
                      setNewKind(k);
                      const tpl = PROVIDER_TEMPLATES.find((t) => t.kind === k)!;
                      setNewModel(tpl.defaultModel);
                      setNewBaseUrl(tpl.defaultBaseUrl);
                    }}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-[12.5px] text-white"
                  >
                    {PROVIDER_TEMPLATES.map((t) => (
                      <option key={t.kind} value={t.kind}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-white/50">Görünen Ad</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Örn: Benim GPT-4o / Yerel Qwen"
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-[12.5px] text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-white/50">Model Adı</label>
                  <input
                    type="text"
                    value={newModel}
                    onChange={(e) => setNewModel(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-[12.5px] text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-white/50">Base URL</label>
                  <input
                    type="text"
                    value={newBaseUrl}
                    onChange={(e) => setNewBaseUrl(e.target.value)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-[12.5px] text-white font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddAi(false)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 text-[12px] text-white cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-[#30D158] text-[#041a09] text-[12px] font-semibold cursor-pointer"
                >
                  Sağlayıcıyı Kaydet
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {aiProviders.map((p) => {
              const hasKey = p.secretKeyName ? savedKeys[p.id] : true;
              return (
                <div
                  key={p.id}
                  className={`apple-card rounded-2xl p-4 space-y-3 ${
                    p.isDefault ? 'ring-1 ring-[#BF5AF2]/70' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-semibold text-white">{p.name}</span>
                        {p.isDefault && (
                          <span className="px-2 py-0.5 rounded-full bg-[#BF5AF2]/20 text-[#E0AAFF] text-[10px] font-semibold">
                            Varsayılan
                          </span>
                        )}
                      </div>
                      <div className="text-[11.5px] text-white/50 font-mono mt-0.5">
                        {p.kind} • {p.model}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {!p.isDefault && (
                        <button
                          onClick={() => setDefaultAiProvider(p.id)}
                          className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] text-white cursor-pointer"
                        >
                          Varsayılan Yap
                        </button>
                      )}
                      <button
                        onClick={() => removeAiProvider(p.id)}
                        className="p-1.5 rounded-lg text-white/40 hover:text-[#FF453A] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Model quick edit */}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={p.model}
                      onChange={(e) => updateAiProvider(p.id, { model: e.target.value })}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-black/35 border border-white/10 text-[11.5px] text-white font-mono"
                      placeholder="Model adı"
                    />
                    <button
                      onClick={() => handleTestProvider(p)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#0A84FF]/20 hover:bg-[#0A84FF]/30 border border-[#0A84FF]/40 text-[#64D2FF] text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <Zap className="w-3 h-3" />
                      <span>Test Et</span>
                    </button>
                  </div>

                  {/* Keychain Secret Input if needed */}
                  {p.kind !== 'ollama' && (
                    <div className="flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-white/40 shrink-0" />
                      <input
                        type="password"
                        value={keyInputs[p.id] ?? ''}
                        onChange={(e) =>
                          setKeyInputs((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        placeholder={
                          hasKey ? 'Keychain’de kayıtlı ✓ (değiştirmek için yaz)' : 'API Anahtarı yapıştır...'
                        }
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-black/35 border border-white/10 text-[11.5px] text-white"
                      />
                      <button
                        onClick={() => handleSaveProviderKey(p)}
                        className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] text-white cursor-pointer"
                      >
                        Kaydet
                      </button>
                      {hasKey && p.secretKeyName && (
                        <button
                          onClick={async () => {
                            await deleteSecretNative(p.secretKeyName!);
                            setSavedKeys((prev) => ({ ...prev, [p.id]: false }));
                          }}
                          className="p-1.5 text-white/40 hover:text-[#FF453A] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}

                  {testResults[p.id] && (
                    <div className="text-[11px] text-white/80 bg-black/30 px-2.5 py-1.5 rounded-lg">
                      {testResults[p.id]}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* SECTION 2: MCP CARTRIDGES */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Plug className="w-4 h-4 text-[#30D158]" />
              <h2 className="text-[16px] font-semibold text-white">
                2. Bot MCP Kartuşları (Botun Kullanacağı Araçlar)
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleImportClaude}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white text-[12px] font-medium cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#64D2FF]" />
                <span>Claude’dan İçe Aktar</span>
              </button>
              <button
                onClick={() => setShowAddMcp((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#30D158] text-[#041a09] text-[12px] font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Özel MCP Bağla</span>
              </button>
            </div>
          </div>

          {showAddMcp && (
            <form onSubmit={handleCreateMcp} className="apple-card rounded-2xl p-4 space-y-3 border border-[#30D158]/40">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] text-white/50">Kartuş Adı</label>
                  <input
                    type="text"
                    value={mcpName}
                    onChange={(e) => setMcpName(e.target.value)}
                    placeholder="Örn: Notion veya Özel MCP"
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-[12.5px] text-white"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-white/50">Bağlantı Türü</label>
                  <select
                    value={mcpTransport}
                    onChange={(e) => setMcpTransport(e.target.value as 'stdio' | 'http')}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-[12.5px] text-white"
                  >
                    <option value="stdio">Yerel Komut (stdio / npx / uvx)</option>
                    <option value="http">Uzak Sunucu (HTTP / SSE)</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] text-white/50">Güvenlik Kalkanı</label>
                  <select
                    value={mcpGuardrail}
                    onChange={(e) => setMcpGuardrail(e.target.value as McpGuardrail)}
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-[12.5px] text-white"
                  >
                    <option value="auto_run">🟢 Otomatik Çalışsın</option>
                    <option value="moderator_approval">🟡 Moderatör Buton Onaylı</option>
                    <option value="admin_only">🔴 Sadece Yöneticiler</option>
                  </select>
                </div>
              </div>

              {mcpTransport === 'stdio' ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] text-white/50">Komut</label>
                    <input
                      type="text"
                      value={mcpCommand}
                      onChange={(e) => setMcpCommand(e.target.value)}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-[12.5px] text-white font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] text-white/50">Argümanlar</label>
                    <input
                      type="text"
                      value={mcpArgs}
                      onChange={(e) => setMcpArgs(e.target.value)}
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-[12.5px] text-white font-mono"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="text-[11px] text-white/50">MCP Sunucu URL</label>
                  <input
                    type="text"
                    value={mcpUrl}
                    onChange={(e) => setMcpUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full mt-1 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-[12.5px] text-white font-mono"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddMcp(false)}
                  className="px-3 py-1.5 rounded-xl bg-white/10 text-[12px] text-white cursor-pointer"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-[#30D158] text-[#041a09] text-[12px] font-semibold cursor-pointer"
                >
                  MCP Ekle
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mcpServers.map((m) => (
              <div
                key={m.id}
                className={`apple-card rounded-2xl p-4 flex flex-col justify-between gap-3 ${
                  m.enabled ? 'ring-1 ring-[#30D158]/50' : 'opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="w-10 h-10 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-xl shrink-0">
                      {m.emoji}
                    </span>
                    <div>
                      <h3 className="text-[14px] font-semibold text-white">{m.name}</h3>
                      <p className="text-[12px] text-white/60 mt-0.5">{m.description}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => upsertMcpServer({ ...m, enabled: !m.enabled })}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer shrink-0 ${
                      m.enabled
                        ? 'bg-[#30D158] text-[#041a09]'
                        : 'bg-white/10 text-white/75 hover:bg-white/20'
                    }`}
                  >
                    {m.enabled ? 'Aktif ✓' : 'Tak'}
                  </button>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/[0.07]">
                  <div className="flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#FF9F0A]" />
                    <select
                      value={m.guardrail}
                      onChange={(e) =>
                        upsertMcpServer({ ...m, guardrail: e.target.value as McpGuardrail })
                      }
                      className="bg-black/30 border border-white/10 rounded-lg px-2 py-1 text-[11px] text-white/85"
                    >
                      <option value="auto_run">🟢 Otomatik Çalışır</option>
                      <option value="moderator_approval">🟡 Moderatör Onaylı</option>
                      <option value="admin_only">🔴 Sadece Yönetici</option>
                    </select>
                  </div>
                  <button
                    onClick={() => removeMcpServer(m.id)}
                    className="p-1 text-white/35 hover:text-[#FF453A] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 3: EXTERNAL AI -> CORDCRAFT MCP SERVER */}
        <section className="apple-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-white">
                3. Dış Yapay Zekaları CordCraft’a Bağla (CordCraft MCP Sunucusu)
              </h2>
              <p className="text-[12.5px] text-white/60 mt-0.5">
                Antigravity, Claude Desktop veya Cursor’a aşağıdaki MCP ayarını ekleyerek botuna konuşarak yeni özellikler ekletebilirsin.
              </p>
            </div>
            <button
              onClick={() => {
                navigator.clipboard.writeText(externalMcpSnippet);
                setCopiedMcpConfig(true);
                setTimeout(() => setCopiedMcpConfig(false), 1800);
              }}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[12px] text-white flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              {copiedMcpConfig ? <Check className="w-3.5 h-3.5 text-[#30D158]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedMcpConfig ? 'Kopyalandı' : 'MCP Ayarını Kopyala'}</span>
            </button>
          </div>
          <pre className="p-3 rounded-xl bg-black/45 border border-white/[0.08] text-[11px] font-mono text-[#64D2FF] overflow-x-auto">
            {externalMcpSnippet}
          </pre>
        </section>
      </div>
    </div>
  );
}
