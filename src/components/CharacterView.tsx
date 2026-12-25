import { CheckCircle2, Circle, Sliders, Sparkles, Trophy, Wand2 } from 'lucide-react';
import { CARTRIDGE_CATALOG } from '../engine/presets';
import { useAppStore } from '../store/useAppStore';

const AVATAR_CHOICES = ['🦉', '🤖', '🦊', '🐉', '⚡', '🛸', '🎮', '🪄'];

const PERSONA_CHOICES: {
  id: 'friendly' | 'moderator' | 'dj' | 'sage';
  label: string;
  desc: string;
}[] = [
  { id: 'friendly', label: 'Sıcakkanlı Rehber', desc: 'Yardımsever ve samimi' },
  { id: 'moderator', label: 'Disiplinli Kalkan', desc: 'Kuralcı ve koruyucu' },
  { id: 'dj', label: 'Enerjik Sunucu', desc: 'Eğlenceli ve hareketli' },
  { id: 'sage', label: 'Bilge Arşivci', desc: 'Kısa, net ve bilgili' },
];

export function CharacterView() {
  const character = useAppStore((s) => s.blueprint.character);
  const equippedCartridges = useAppStore((s) => s.blueprint.equippedCartridges);
  const updateCharacter = useAppStore((s) => s.updateCharacter);
  const toggleCartridge = useAppStore((s) => s.toggleCartridge);
  const openCartridgeInCanvas = useAppStore((s) => s.openCartridgeInCanvas);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const setAiCoBuilderOpen = useAppStore((s) => s.setAiCoBuilderOpen);
  const quests = useAppStore((s) => s.quests);

  const completedCount = quests.filter((q) => q.completed).length;

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0A84FF]/15 border border-[#0A84FF]/30 text-[#64D2FF] text-[11px] font-medium mb-2">
              <Sparkles className="w-3 h-3" />
              <span>Katman 1 • Sıfır Kod Kartuş Modu</span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">
              Bot Karakterini Tasarla & Yetenek Kuşan
            </h1>
            <p className="text-[13.5px] text-white/60 mt-1">
              Tek tıkla hazır özellikleri tak, AI & MCP bağla veya sağdaki Antrenman Arenası’nda anında test et.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column */}
          <div className="lg:col-span-5 space-y-5">
            <div className="apple-card rounded-2xl p-5 space-y-5">
              <div className="flex items-center gap-4">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-inner border border-white/15 shrink-0"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, ${character.accentColor}44, rgba(20,20,26,0.9))`,
                  }}
                >
                  {character.avatarEmoji}
                </div>
                <div className="flex-1 min-w-0">
                  <label className="text-[11px] uppercase tracking-wider text-white/45 font-medium">
                    Bot Adı
                  </label>
                  <input
                    type="text"
                    value={character.name}
                    onChange={(e) => updateCharacter({ name: e.target.value })}
                    className="w-full mt-1 px-3 py-1.5 rounded-xl bg-black/30 border border-white/10 text-[15px] font-semibold text-white focus:outline-none focus:border-[#0A84FF]"
                  />
                </div>
              </div>

              <div>
                <span className="text-[11px] uppercase tracking-wider text-white/45 font-medium">
                  Simge Seç
                </span>
                <div className="grid grid-cols-8 gap-1.5 mt-2">
                  {AVATAR_CHOICES.map((emoji) => (
                    <button
                      key={emoji}
                      onClick={() => updateCharacter({ avatarEmoji: emoji })}
                      className={`h-9 rounded-xl text-lg flex items-center justify-center transition cursor-pointer ${
                        character.avatarEmoji === emoji
                          ? 'bg-[#0A84FF]/25 border border-[#0A84FF] scale-105'
                          : 'bg-white/[0.04] border border-white/[0.06] hover:bg-white/[0.1]'
                      }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-[11px] uppercase tracking-wider text-white/45 font-medium">
                  Karakter Kişiliği
                </span>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  {PERSONA_CHOICES.map((p) => {
                    const active = character.persona === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => updateCharacter({ persona: p.id })}
                        className={`text-left p-2.5 rounded-xl border transition cursor-pointer ${
                          active
                            ? 'bg-[#0A84FF]/15 border-[#0A84FF]/60'
                            : 'bg-white/[0.03] border-white/[0.07] hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="text-[12.5px] font-medium text-white">{p.label}</div>
                        <div className="text-[11px] text-white/50 mt-0.5">{p.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider text-white/45 font-medium">
                  Discord Durum Yazısı
                </label>
                <input
                  type="text"
                  value={character.statusText}
                  onChange={(e) => updateCharacter({ statusText: e.target.value })}
                  className="w-full mt-1.5 px-3 py-2 rounded-xl bg-black/30 border border-white/10 text-[12.5px] text-white/90 focus:outline-none focus:border-[#0A84FF]"
                />
              </div>
            </div>

            {/* Quests */}
            <div className="apple-card rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#FF9F0A]" />
                  <h2 className="text-[14px] font-semibold text-white">Başlangıç Görevleri</h2>
                </div>
                <span className="text-[12px] font-medium text-[#FF9F0A]">
                  {completedCount}/{quests.length} Tamamlandı
                </span>
              </div>

              <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#FF9F0A] to-[#30D158] transition-all duration-500"
                  style={{ width: `${(completedCount / quests.length) * 100}%` }}
                />
              </div>

              <div className="space-y-2 pt-1">
                {quests.map((q) => (
                  <div
                    key={q.id}
                    className={`p-3 rounded-xl border flex items-start gap-2.5 transition ${
                      q.completed
                        ? 'bg-[#30D158]/10 border-[#30D158]/30'
                        : 'bg-white/[0.03] border-white/[0.06]'
                    }`}
                  >
                    {q.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-[#30D158] shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-white/30 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[12.5px] font-medium ${
                            q.completed ? 'text-[#30D158] line-through' : 'text-white'
                          }`}
                        >
                          {q.title}
                        </span>
                        <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-white/[0.06] text-white/70 shrink-0">
                          {q.rewardBadge}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-white/55 mt-0.5 leading-snug">
                        {q.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: 8 Skill Cartridges */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-white">
                Tak-Çalıştır Yetenek Kartuşları
              </h2>
              <span className="text-[12px] text-white/50">
                {equippedCartridges.length} / {CARTRIDGE_CATALOG.length} Kuşanıldı
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {CARTRIDGE_CATALOG.map((cart) => {
                const equipped = equippedCartridges.includes(cart.id);
                return (
                  <div
                    key={cart.id}
                    className={`apple-card rounded-2xl p-4 flex flex-col justify-between transition-all duration-200 ${
                      equipped
                        ? 'ring-1 ring-[#30D158]/60 bg-[#30D158]/[0.06]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-xl border border-white/10"
                          style={{ background: `${cart.accent}22` }}
                        >
                          {cart.emoji}
                        </div>
                        <button
                          onClick={() => toggleCartridge(cart.id)}
                          className={`px-3 py-1 rounded-full text-[11.5px] font-semibold transition cursor-pointer ${
                            equipped
                              ? 'bg-[#30D158] text-[#041a09]'
                              : 'bg-white/10 text-white/80 hover:bg-white/20'
                          }`}
                        >
                          {equipped ? 'Kuşanıldı ✓' : 'Tak'}
                        </button>
                      </div>

                      <h3 className="text-[14px] font-semibold text-white mt-3">{cart.title}</h3>
                      <p className="text-[12px] text-white/60 mt-1 leading-relaxed">
                        {cart.subtitle}
                      </p>
                    </div>

                    <div className="mt-3.5 pt-2.5 border-t border-white/[0.07] flex items-center justify-between">
                      <span className="text-[11px] text-white/40">
                        {cart.flowIds.length} hazır akış
                      </span>
                      <button
                        onClick={() => openCartridgeInCanvas(cart.id)}
                        className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#64D2FF] hover:text-white transition cursor-pointer"
                      >
                        <Sliders className="w-3 h-3" />
                        <span>İçini Aç</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Active AI & MCP Action Banner */}
            <div className="rounded-2xl p-4 border border-[#BF5AF2]/40 bg-gradient-to-r from-[#BF5AF2]/15 via-[#0A84FF]/10 to-transparent flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#BF5AF2]/25 border border-[#BF5AF2]/45 flex items-center justify-center text-xl shrink-0">
                  🧠
                </div>
                <div>
                  <h3 className="text-[13.5px] font-semibold text-white">
                    AI & MCP Stüdyosu Aktif!
                  </h3>
                  <p className="text-[11.5px] text-white/65">
                    İstediğin AI sağlayıcısını bağla veya yapay zekaya konuşarak yeni özellik eklet.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('aimcp')}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-[11.5px] font-medium text-white cursor-pointer"
                >
                  AI & MCP Ayarları
                </button>
                <button
                  onClick={() => setAiCoBuilderOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-[#BF5AF2] hover:brightness-110 text-white text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>AI ile Özellik Ekle</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
