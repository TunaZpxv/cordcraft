import type { AiProviderConfig, BotBlueprint, BotFlow } from './schema';
import { NODE_CATALOG } from './catalog';
import { aiHttpRequestNative, isTauriEnvironment } from './bridge';

export interface ChatTurn {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function callAiProvider(
  provider: AiProviderConfig,
  messages: ChatTurn[]
): Promise<string> {
  const kind = provider.kind;
  const model = provider.model.trim();

  if (kind === 'ollama') {
    const base = (provider.baseUrl || 'http://127.0.0.1:11434').replace(/\/+$/, '');
    const url = `${base}/api/chat`;
    const body = JSON.stringify({ model, messages, stream: false });
    const text = isTauriEnvironment()
      ? await aiHttpRequestNative({
          url,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
        })
      : await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body,
        }).then(async (r) => {
          if (!r.ok) throw new Error(`Ollama hatası (${r.status})`);
          return r.text();
        });
    const parsed = JSON.parse(text);
    return parsed?.message?.content ?? parsed?.response ?? '';
  }

  if (kind === 'anthropic') {
    const base = (provider.baseUrl || 'https://api.anthropic.com/v1').replace(/\/+$/, '');
    const url = `${base}/messages`;
    const sys = messages.find((m) => m.role === 'system')?.content;
    const nonSys = messages.filter((m) => m.role !== 'system');
    const body = JSON.stringify({
      model,
      max_tokens: 2048,
      ...(sys ? { system: sys } : {}),
      messages: nonSys.map((m) => ({ role: m.role, content: m.content })),
    });
    if (!isTauriEnvironment()) {
      throw new Error('Anthropic API anahtarı güvenliği için macOS uygulamasını kullanın.');
    }
    const text = await aiHttpRequestNative({
      url,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01',
      },
      body,
      secretKeyName: provider.secretKeyName || 'ai_key_anthropic',
      authHeaderName: 'x-api-key',
      authPrefix: '',
    });
    const parsed = JSON.parse(text);
    return parsed?.content?.[0]?.text ?? '';
  }

  if (kind === 'gemini') {
    const base = (provider.baseUrl || 'https://generativelanguage.googleapis.com/v1beta').replace(
      /\/+$/,
      ''
    );
    const url = `${base}/models/${model}:generateContent`;
    const sys = messages.find((m) => m.role === 'system')?.content;
    const contents = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));
    const body = JSON.stringify({
      ...(sys ? { systemInstruction: { parts: [{ text: sys }] } } : {}),
      contents,
    });
    if (!isTauriEnvironment()) {
      throw new Error('Gemini API anahtarı güvenliği için macOS uygulamasını kullanın.');
    }
    const text = await aiHttpRequestNative({
      url,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      secretKeyName: provider.secretKeyName || 'ai_key_gemini',
      authHeaderName: 'x-goog-api-key',
      authPrefix: '',
    });
    const parsed = JSON.parse(text);
    return parsed?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  }

  // OpenAI / OpenRouter / Groq / Custom OpenAI-compatible
  const defaultBases: Record<string, string> = {
    openai: 'https://api.openai.com/v1',
    openrouter: 'https://openrouter.ai/api/v1',
    groq: 'https://api.groq.com/openai/v1',
    custom: 'https://api.openai.com/v1',
  };
  const base = (provider.baseUrl || defaultBases[kind] || 'https://api.openai.com/v1').replace(
    /\/+$/,
    ''
  );
  const url = `${base}/chat/completions`;
  const body = JSON.stringify({ model, messages, temperature: 0.4 });
  if (!isTauriEnvironment()) {
    throw new Error('Bulut AI API anahtarları için macOS uygulamasını kullanın veya Ollama seçin.');
  }
  const text = await aiHttpRequestNative({
    url,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    secretKeyName: provider.secretKeyName,
    authHeaderName: 'Authorization',
    authPrefix: 'Bearer ',
  });
  const parsed = JSON.parse(text);
  return parsed?.choices?.[0]?.message?.content ?? '';
}

function buildFallbackFlowFromPrompt(prompt: string): BotFlow {
  const lower = prompt.toLowerCase();
  const ts = Date.now().toString(36);

  if (lower.includes('bilet') || lower.includes('ticket') || lower.includes('destek')) {
    return {
      id: `flow_ai_${ts}`,
      name: 'AI: Destek Bileti Sistemi',
      description: prompt,
      enabled: true,
      nodes: [
        {
          id: `n1_${ts}`,
          type: 'gameCard',
          position: { x: 80, y: 140 },
          data: {
            typeId: 'trigger.slash_command',
            label: '/destek Komutu',
            config: { commandName: 'destek', description: 'Özel destek bileti aç' },
          },
        },
        {
          id: `n2_${ts}`,
          type: 'gameCard',
          position: { x: 420, y: 140 },
          data: {
            typeId: 'action.create_ticket',
            label: 'Destek Kanalı Aç',
            config: {
              prefix: 'destek',
              welcomeText: 'Merhaba {user}, destek talebin oluşturuldu!',
            },
          },
        },
      ],
      edges: [
        {
          id: `e1_${ts}`,
          source: `n1_${ts}`,
          sourceHandle: 'exec',
          target: `n2_${ts}`,
          targetHandle: 'exec',
        },
      ],
    };
  }

  if (lower.includes('anket') || lower.includes('oylama') || lower.includes('poll')) {
    return {
      id: `flow_ai_${ts}`,
      name: 'AI: Topluluk Anketi',
      description: prompt,
      enabled: true,
      nodes: [
        {
          id: `n1_${ts}`,
          type: 'gameCard',
          position: { x: 80, y: 140 },
          data: {
            typeId: 'trigger.slash_command',
            label: '/oylama Komutu',
            config: { commandName: 'oylama', description: 'Hızlı anket başlat' },
          },
        },
        {
          id: `n2_${ts}`,
          type: 'gameCard',
          position: { x: 420, y: 140 },
          data: {
            typeId: 'action.create_poll',
            label: 'Anket Gönder',
            config: {
              question: 'Yeni sunucu etkinliği ne olsun?',
              options: 'Turnuva, Sohbet Gecesi, Çekiliş',
            },
          },
        },
      ],
      edges: [
        {
          id: `e1_${ts}`,
          source: `n1_${ts}`,
          sourceHandle: 'exec',
          target: `n2_${ts}`,
          targetHandle: 'exec',
        },
      ],
    };
  }

  // Generic AI-powered /sor command
  return {
    id: `flow_ai_${ts}`,
    name: `AI: ${prompt.slice(0, 28)}`,
    description: prompt,
    enabled: true,
    nodes: [
      {
        id: `n1_${ts}`,
        type: 'gameCard',
        position: { x: 80, y: 140 },
        data: {
          typeId: 'trigger.slash_command',
          label: '/sor Komutu',
          config: { commandName: 'sor', description: prompt.slice(0, 80) },
        },
      },
      {
        id: `n2_${ts}`,
        type: 'gameCard',
        position: { x: 420, y: 140 },
        data: {
          typeId: 'ai.agent_reply',
          label: 'AI Ajan Yanıtla',
          config: {
            providerId: 'default',
            systemPrompt: `Kullanıcının isteği doğrultusunda yardımcı ol: ${prompt}`,
            useMcp: true,
          },
        },
      },
    ],
    edges: [
      {
        id: `e1_${ts}`,
        source: `n1_${ts}`,
        sourceHandle: 'exec',
        target: `n2_${ts}`,
        targetHandle: 'exec',
      },
    ],
  };
}

export async function generateFlowWithAi(
  prompt: string,
  provider: AiProviderConfig | undefined,
  _blueprint: BotBlueprint
): Promise<{ flow: BotFlow; usedFallback: boolean; note?: string }> {
  if (!provider) {
    return {
      flow: buildFallbackFlowFromPrompt(prompt),
      usedFallback: true,
      note: 'Aktif AI sağlayıcısı bulunamadığı için akıllı şablon üretildi.',
    };
  }

  const catalogLines = NODE_CATALOG.map(
    (c) =>
      `- ${c.typeId} (${c.title}): outputs=[${c.outputs.map((o) => o.id).join(',')}], defaultConfig=${JSON.stringify(c.defaultConfig)}`
  ).join('\n');

  const sys = `Sen CordCraft Discord Bot Stüdyosu'nun yapay zeka mimarısın.
Kullanıcının istediği Discord bot özelliğini SADECE aşağıdaki blokları kullanarak geçerli bir JSON akışına dönüştür.
Yanıt olarak SADECE saf JSON döndür (markdown veya açıklama yazma):
{
  "name": "Kısa Türkçe Akış Adı",
  "description": "Ne yaptığı",
  "nodes": [
    { "id": "n1", "type": "gameCard", "position": { "x": 80, "y": 140 }, "data": { "typeId": "...", "label": "...", "config": { ... } } }
  ],
  "edges": [
    { "id": "e1", "source": "n1", "sourceHandle": "exec", "target": "n2", "targetHandle": "exec" }
  ]
}

Kullanılabilir Bloklar:
${catalogLines}`;

  try {
    const raw = await callAiProvider(provider, [
      { role: 'system', content: sys },
      { role: 'user', content: prompt },
    ]);
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('JSON çıktısı ayrıştırılamadı.');
    const parsed = JSON.parse(match[0]);
    if (!Array.isArray(parsed.nodes) || parsed.nodes.length === 0) {
      throw new Error('Geçersiz düğüm listesi.');
    }

    const ts = Date.now().toString(36);
    const idMap = new Map<string, string>();
    const nodes = parsed.nodes.map((n: Record<string, unknown>, idx: number) => {
      const oldId = String(n.id ?? `n${idx}`);
      const newId = `${oldId}_${ts}`;
      idMap.set(oldId, newId);
      const data = (n.data as Record<string, unknown>) ?? {};
      return {
        id: newId,
        type: 'gameCard' as const,
        position: (n.position as { x: number; y: number }) ?? { x: 80 + idx * 320, y: 140 },
        data: {
          typeId: String(data.typeId ?? 'action.reply_text') as BotFlow['nodes'][0]['data']['typeId'],
          label: String(data.label ?? 'Kart'),
          config: (data.config as Record<string, unknown>) ?? {},
        },
      };
    });

    const edges = (Array.isArray(parsed.edges) ? parsed.edges : []).map(
      (e: Record<string, unknown>, idx: number) => ({
        id: `e_${idx}_${ts}`,
        source: idMap.get(String(e.source)) ?? String(e.source),
        sourceHandle: String(e.sourceHandle ?? 'exec'),
        target: idMap.get(String(e.target)) ?? String(e.target),
        targetHandle: String(e.targetHandle ?? 'exec'),
      })
    );

    return {
      flow: {
        id: `flow_ai_${ts}`,
        name: String(parsed.name ?? 'AI Özelliği'),
        description: String(parsed.description ?? prompt),
        enabled: true,
        nodes,
        edges,
      },
      usedFallback: false,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      flow: buildFallbackFlowFromPrompt(prompt),
      usedFallback: true,
      note: `AI bağlantısı yanıt vermedi (${msg}); akıllı şablon üretildi.`,
    };
  }
}
