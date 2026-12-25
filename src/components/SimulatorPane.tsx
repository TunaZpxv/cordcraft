import { useEffect, useRef, useState } from 'react';
import { Hash, Send, Sparkles, Trash2, UserPlus, Dices, Trophy, Bot } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

export function SimulatorPane() {
  const mockUsers = useAppStore((s) => s.mockUsers);
  const activeMockUserId = useAppStore((s) => s.activeMockUserId);
  const setActiveMockUserId = useAppStore((s) => s.setActiveMockUserId);
  const activeChannelId = useAppStore((s) => s.activeChannelId);
  const setActiveChannelId = useAppStore((s) => s.setActiveChannelId);
  const messages = useAppStore((s) => s.messages);
  const botName = useAppStore((s) => s.blueprint.character.name);
  const triggerArenaEvent = useAppStore((s) => s.triggerArenaEvent);
  const clearArenaMessages = useAppStore((s) => s.clearArenaMessages);

  const [input, setInput] = useState('');
  const feedRef = useRef<HTMLDivElement>(null);

  const activeUser = mockUsers.find((u) => u.id === activeMockUserId) ?? mockUsers[0];
  const channelMessages = messages.filter((m) => m.channelId === activeChannelId);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [channelMessages.length]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput('');
    if (trimmed.startsWith('/')) {
      const cmd = trimmed.slice(1).split(/\s+/)[0];
      triggerArenaEvent({ type: 'slash_command', commandName: cmd });
    } else {
      triggerArenaEvent({ type: 'message', content: trimmed });
    }
  };

  return (
    <aside className="w-[360px] xl:w-[390px] shrink-0 border-l border-white/[0.08] bg-[#16181f]/90 backdrop-blur-2xl flex flex-col h-full">
      <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between">
        <div>
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#64D2FF]" />
            <h2 className="text-[13px] font-semibold text-white">Antrenman Arenası</h2>
          </div>
          <p className="text-[11px] text-white/45">Token olmadan canlı Discord & AI testi</p>
        </div>
        <button
          onClick={clearArenaMessages}
          title="Sohbeti Temizle"
          className="p-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Roleplay User Switcher */}
      <div className="px-3.5 py-2.5 border-b border-white/[0.06] bg-black/20 space-y-2">
        <div className="flex items-center justify-between text-[10.5px] text-white/45 font-medium uppercase tracking-wider">
          <span>Test Profili</span>
          <span className="text-[#FF9F0A]">
            {activeUser.xp} XP • Sv.{activeUser.level} • 💰{activeUser.coins}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {mockUsers.map((u) => {
            const active = u.id === activeUser.id;
            return (
              <button
                key={u.id}
                onClick={() => setActiveMockUserId(u.id)}
                className={`px-2 py-1.5 rounded-xl border text-left transition cursor-pointer ${
                  active
                    ? 'bg-[#0A84FF]/20 border-[#0A84FF]/60 text-white'
                    : 'bg-white/[0.03] border-white/[0.06] text-white/60 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-1 text-[11.5px] font-medium truncate">
                  <span>{u.avatarEmoji}</span>
                  <span className="truncate">{u.name.split(' ')[0]}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1 pt-0.5">
          <span className="text-[10.5px] text-white/40 mr-1">Roller:</span>
          {activeUser.roles.length === 0 ? (
            <span className="text-[10.5px] text-white/30 italic">Henüz rol yok</span>
          ) : (
            activeUser.roles.map((role) => (
              <span
                key={role}
                className="px-1.5 py-0.5 rounded-md bg-[#30D158]/15 border border-[#30D158]/35 text-[#30D158] text-[10px] font-medium"
              >
                @{role}
              </span>
            ))
          )}
        </div>
      </div>

      {/* Channels */}
      <div className="px-3.5 py-2 border-b border-white/[0.06] flex items-center justify-between gap-2 bg-[#1c1e26]">
        <div className="flex items-center gap-1">
          {['genel', 'hoş-geldin', 'destek'].map((ch) => (
            <button
              key={ch}
              onClick={() => setActiveChannelId(ch)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                activeChannelId === ch
                  ? 'bg-white/15 text-white'
                  : 'text-white/45 hover:text-white/80'
              }`}
            >
              <Hash className="w-3 h-3" />
              <span>{ch}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Quick Action Pills */}
      <div className="px-3.5 py-2 border-b border-white/[0.06] flex flex-wrap gap-1.5">
        <button
          onClick={() => triggerArenaEvent({ type: 'member_join' })}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#30D158]/15 hover:bg-[#30D158]/25 border border-[#30D158]/35 text-[#30D158] text-[11px] font-medium transition cursor-pointer"
        >
          <UserPlus className="w-3 h-3" />
          <span>+ Üye Katıldı</span>
        </button>

        <button
          onClick={() => triggerArenaEvent({ type: 'slash_command', commandName: 'zar' })}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FF9F0A]/15 hover:bg-[#FF9F0A]/25 border border-[#FF9F0A]/35 text-[#FF9F0A] text-[11px] font-medium transition cursor-pointer"
        >
          <Dices className="w-3 h-3" />
          <span>/zar</span>
        </button>

        <button
          onClick={() => triggerArenaEvent({ type: 'slash_command', commandName: 'liderlik' })}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0A84FF]/15 hover:bg-[#0A84FF]/25 border border-[#0A84FF]/35 text-[#64D2FF] text-[11px] font-medium transition cursor-pointer"
        >
          <Trophy className="w-3 h-3" />
          <span>/liderlik</span>
        </button>

        <button
          onClick={() =>
            triggerArenaEvent({
              type: 'message',
              content: `@${botName} merhaba, sunucuda neler yapabilirsin?`,
            })
          }
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#BF5AF2]/15 hover:bg-[#BF5AF2]/25 border border-[#BF5AF2]/35 text-[#E0AAFF] text-[11px] font-medium transition cursor-pointer"
        >
          <Bot className="w-3 h-3" />
          <span>@Bot Sor</span>
        </button>
      </div>

      {/* Message Feed */}
      <div ref={feedRef} className="flex-1 overflow-y-auto p-3.5 space-y-3.5 bg-[#1e1f26]">
        {channelMessages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-2.5 ${
              msg.isSystem ? 'bg-white/[0.04] p-2.5 rounded-xl border border-white/[0.06]' : ''
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-[#2b2d38] border border-white/10 flex items-center justify-center text-sm shrink-0">
              {msg.authorAvatar}
            </div>

            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[12.5px] font-semibold text-white">{msg.authorName}</span>
                {msg.isBot && !msg.isSystem && (
                  <span className="px-1.5 py-0.2 rounded bg-[#5865F2] text-white text-[9.5px] font-bold uppercase">
                    BOT
                  </span>
                )}
                <span className="text-[10px] text-white/35">{msg.timestamp}</span>
              </div>

              {msg.content && (
                <p className="text-[12.5px] text-[#dbdee1] leading-relaxed break-words whitespace-pre-line">
                  {msg.content}
                </p>
              )}

              {msg.embed && (
                <div
                  className="mt-1 p-3 rounded-lg bg-[#2b2d31] border-l-4 space-y-1.5"
                  style={{ borderLeftColor: msg.embed.color }}
                >
                  <div className="text-[13px] font-semibold text-white">{msg.embed.title}</div>
                  <div className="text-[12px] text-[#dbdee1] whitespace-pre-line leading-snug">
                    {msg.embed.description}
                  </div>
                  {msg.embed.footer && (
                    <div className="text-[10.5px] text-white/45 pt-1">{msg.embed.footer}</div>
                  )}
                </div>
              )}

              {msg.poll && (
                <div className="mt-1 p-3 rounded-xl bg-[#2b2d31] border border-white/10 space-y-2">
                  <div className="text-[12.5px] font-semibold text-white">📊 {msg.poll.question}</div>
                  <div className="space-y-1">
                    {msg.poll.options.map((opt, idx) => (
                      <div
                        key={idx}
                        className="px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-[#5865F2]/30 border border-white/10 text-[11.5px] text-white cursor-pointer"
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {msg.embed?.buttons && msg.embed.buttons.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1.5">
                  {msg.embed.buttons.map((btn) => (
                    <button
                      key={btn.id}
                      onClick={() => triggerArenaEvent({ type: 'button_click', buttonId: btn.id })}
                      className={`px-3 py-1.5 rounded-md text-[12px] font-medium text-white transition cursor-pointer active:scale-95 ${
                        btn.style === 'success'
                          ? 'bg-[#248046] hover:bg-[#1a6334]'
                          : btn.style === 'danger'
                          ? 'bg-[#da373c] hover:bg-[#a1282c]'
                          : 'bg-[#5865F2] hover:bg-[#4752c4]'
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              )}

              {msg.reactions && msg.reactions.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {msg.reactions.map((r, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#2b2d31] border border-[#5865F2]/50 text-[11px] text-white"
                    >
                      <span>{r.emoji}</span>
                      <span>{r.count}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSend}
        className="p-3 border-t border-white/[0.07] bg-[#16181f] flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`#${activeChannelId} kanalına yaz veya /komut dene...`}
          className="flex-1 px-3 py-2 rounded-xl bg-[#262832] border border-white/[0.08] text-[12.5px] text-white placeholder:text-white/35 focus:outline-none focus:border-[#0A84FF]"
        />
        <button
          type="submit"
          className="p-2 rounded-xl bg-[#0A84FF] hover:brightness-110 text-white transition cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
}
