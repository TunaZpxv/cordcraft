import { useState } from 'react';
import { Loader2, Sparkles, Wand2, X } from 'lucide-react';
import { generateFlowWithAi } from '../engine/aiService';
import { useAppStore } from '../store/useAppStore';

const SUGGESTIONS = [
  'Üyelere /destek yazınca özel destek bileti kanalı açan bir sistem kur',
  'Topluluk için /oylama komutuyla anket başlatan akış ekle',
  'Kullanıcılar /sor yazdığında AI & MCP ile akıllı cevap veren özellik ekle',
];

export function AiCoBuilderModal() {
  const open = useAppStore((s) => s.aiCoBuilderOpen);
  const setOpen = useAppStore((s) => s.setAiCoBuilderOpen);
  const blueprint = useAppStore((s) => s.blueprint);
  const insertGeneratedFlow = useAppStore((s) => s.insertGeneratedFlow);
  const addLog = useAppStore((s) => s.addLog);

  const [prompt, setPrompt] = useState('');
  const [selectedProviderId, setSelectedProviderId] = useState<string>('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const providers = blueprint.aiProviders;
  const activeProvider =
    providers.find((p) => p.id === selectedProviderId) ??
    providers.find((p) => p.isDefault && p.enabled) ??
    providers.find((p) => p.enabled);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;
    setLoading(true);
    try {
      const res = await generateFlowWithAi(prompt.trim(), activeProvider, blueprint);
      insertGeneratedFlow(res.flow);
      addLog(
        res.usedFallback ? 'warn' : 'success',
        res.note
          ? `${res.note} ("${res.flow.name}" eklendi)`
          : `✨ AI yeni özellik ekledi: "${res.flow.name}"`
      );
      setPrompt('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-md p-4">
      <div className="w-full max-w-xl apple-glass-elevated rounded-3xl p-6 space-y-5 border border-white/15">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#BF5AF2] to-[#0A84FF] flex items-center justify-center shadow-lg shadow-[#BF5AF2]/25">
              <Wand2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-[16px] font-semibold text-white">
                AI ile Bota Yeni İşlev Ekle
              </h2>
              <p className="text-[12px] text-white/60">
                Ne istediğini Türkçe yaz; yapay zeka blokları Büyü Masası’na otomatik dizsin.
              </p>
            </div>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-xl text-white/50 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4">
          <div>
            <label className="text-[11px] uppercase tracking-wider text-white/45 font-medium">
              Kullanılacak Yapay Zeka
            </label>
            <select
              value={activeProvider?.id ?? ''}
              onChange={(e) => setSelectedProviderId(e.target.value)}
              className="w-full mt-1.5 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-[12.5px] text-white"
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.model}) {p.enabled ? '' : '— Pasif'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] uppercase tracking-wider text-white/45 font-medium">
              Botuna Ne Özellik Eklemek İstersin?
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Örn: /destek yazınca kullanıcıya özel destek bileti açsın..."
              className="w-full mt-1.5 px-3.5 py-2.5 rounded-2xl bg-black/40 border border-white/10 text-[13px] text-white focus:outline-none focus:border-[#BF5AF2]"
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] text-white/45">Hızlı Örnekler:</span>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setPrompt(s)}
                  className="text-left px-2.5 py-1 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-[11px] text-white/75 cursor-pointer transition"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-4 py-2 rounded-xl bg-white/10 text-[12.5px] text-white cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#BF5AF2] to-[#0A84FF] text-white text-[12.5px] font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Oluşturuluyor...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Özelliği Oluştur</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
