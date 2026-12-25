import { Play, Square, PanelRight, Volume2, VolumeX, Sparkles, Wand2 } from 'lucide-react';
import { useAppStore, type AppTab } from '../store/useAppStore';

const TABS: { id: AppTab; label: string }[] = [
  { id: 'character', label: 'Karakter & Kartuşlar' },
  { id: 'canvas', label: 'Büyü Masası' },
  { id: 'aimcp', label: 'AI & MCP' },
  { id: 'deploy', label: 'Yayınla & Bağla' },
];

export function Titlebar() {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const simulatorOpen = useAppStore((s) => s.simulatorOpen);
  const toggleSimulator = useAppStore((s) => s.toggleSimulator);
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const toggleSound = useAppStore((s) => s.toggleSound);
  const setAiCoBuilderOpen = useAppStore((s) => s.setAiCoBuilderOpen);
  const character = useAppStore((s) => s.blueprint.character);
  const botStatus = useAppStore((s) => s.botStatus);
  const startRealBot = useAppStore((s) => s.startRealBot);
  const stopRealBot = useAppStore((s) => s.stopRealBot);

  const isRunning = botStatus === 'running' || botStatus === 'starting';

  return (
    <header
      data-tauri-drag-region
      className="h-[54px] shrink-0 px-4 pl-20 flex items-center justify-between border-b border-white/[0.08] bg-[#16171d]/80 backdrop-blur-2xl select-none z-30 gap-3"
    >
      {/* Left: Brand & Active Bot Pill */}
      <div className="flex items-center gap-2.5 shrink-0" data-tauri-drag-region>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#0A84FF] to-[#BF5AF2] flex items-center justify-center shadow-sm shadow-[#0A84FF]/30">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-[14px] tracking-tight text-white">CordCraft</span>
        </div>

        <div className="h-4 w-[1px] bg-white/10" />

        <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-white/[0.05] border border-white/[0.08]">
          <span className="text-sm leading-none">{character.avatarEmoji}</span>
          <span className="text-[12px] font-medium text-white/90">{character.name}</span>
          <span
            className={`w-2 h-2 rounded-full ${
              botStatus === 'running'
                ? 'bg-[#30D158] shadow-[0_0_8px_#30D158]'
                : botStatus === 'starting'
                ? 'bg-[#FF9F0A] animate-pulse'
                : botStatus === 'error'
                ? 'bg-[#FF453A]'
                : 'bg-white/25'
            }`}
          />
        </div>
      </div>

      {/* Center: macOS Segmented Control */}
      <nav className="flex items-center p-1 rounded-xl bg-black/35 border border-white/[0.08]">
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium whitespace-nowrap transition-all duration-150 cursor-pointer ${
                active
                  ? 'bg-white/[0.14] text-white shadow-sm'
                  : 'text-white/60 hover:text-white/90'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Right: AI Co-Builder + Controls */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={() => setAiCoBuilderOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-[#BF5AF2]/25 to-[#0A84FF]/25 hover:from-[#BF5AF2]/40 hover:to-[#0A84FF]/40 border border-[#BF5AF2]/45 text-[12px] font-semibold text-white transition cursor-pointer"
        >
          <Wand2 className="w-3.5 h-3.5 text-[#E0AAFF]" />
          <span>AI ile Ekle</span>
        </button>

        <button
          onClick={toggleSound}
          title={soundEnabled ? 'Ses Efektlerini Kapat' : 'Ses Efektlerini Aç'}
          className="p-2 rounded-lg text-white/60 hover:text-white hover:bg-white/[0.07] transition cursor-pointer"
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        <button
          onClick={toggleSimulator}
          title="Antrenman Arenası (Canlı Simülatör)"
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium border transition cursor-pointer ${
            simulatorOpen
              ? 'bg-[#0A84FF]/15 border-[#0A84FF]/40 text-[#64D2FF]'
              : 'bg-white/[0.05] border-white/[0.08] text-white/70 hover:text-white'
          }`}
        >
          <PanelRight className="w-3.5 h-3.5" />
          <span>Arena</span>
        </button>

        <button
          onClick={() => {
            if (isRunning) {
              stopRealBot();
            } else {
              setActiveTab('deploy');
              startRealBot();
            }
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold transition cursor-pointer ${
            isRunning
              ? 'bg-[#FF453A]/20 border border-[#FF453A]/40 text-[#FF6961] hover:bg-[#FF453A]/30'
              : 'bg-[#30D158] text-[#051a0a] hover:brightness-110 shadow-sm shadow-[#30D158]/25'
          }`}
        >
          {isRunning ? (
            <>
              <Square className="w-3 h-3 fill-current" />
              <span>Durdur</span>
            </>
          ) : (
            <>
              <Play className="w-3 h-3 fill-current" />
              <span>Botu Başlat</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
