import type {
  AiProviderConfig,
  BotBlueprint,
  BotFlow,
  CartridgeId,
  McpServerConfig,
  MockUser,
  QuestItem,
} from './schema';

export interface CartridgeMeta {
  id: CartridgeId;
  title: string;
  subtitle: string;
  emoji: string;
  accent: string;
  flowIds: string[];
}

export const CARTRIDGE_CATALOG: CartridgeMeta[] = [
  {
    id: 'welcome-roles',
    title: 'Hoş Geldin & Butonlu Rol',
    subtitle: 'Yeni gelene şık kart atar, tek tıkla Oyuncu veya Tasarımcı rolü verir.',
    emoji: '🎉',
    accent: '#30D158',
    flowIds: ['flow_welcome', 'flow_btn_oyuncu', 'flow_btn_tasarimci'],
  },
  {
    id: 'dice-minigame',
    title: 'Şanslı Zar Oyunu (/zar)',
    subtitle: '/zar yazanlara %50 ihtimalle +50 XP ve sürpriz tebrik kartı verir.',
    emoji: '🎲',
    accent: '#FF9F0A',
    flowIds: ['flow_dice'],
  },
  {
    id: 'xp-levels',
    title: 'XP & Liderlik Tablosu',
    subtitle: 'Sohbette aktif olanlara XP kazandırır ve /liderlik komutunu açar.',
    emoji: '🏆',
    accent: '#0A84FF',
    flowIds: ['flow_leaderboard'],
  },
  {
    id: 'mod-shield',
    title: 'Spam & Küfür Kalkanı',
    subtitle: 'Yasaklı kelime yazanları otomatik yakalar ve 5 dakika susturur.',
    emoji: '🛡️',
    accent: '#FF453A',
    flowIds: ['flow_mod_shield'],
  },
  {
    id: 'ticket-system',
    title: 'Destek Bileti (Ticket)',
    subtitle: '/bilet komutuyla üyelere özel gizli destek kanalı açar.',
    emoji: '🎫',
    accent: '#64D2FF',
    flowIds: ['flow_ticket'],
  },
  {
    id: 'economy-shop',
    title: 'Ekonomi & Günlük Altın',
    subtitle: '/günlük komutuyla 100 Altın dağıtır, bakiye biriktirmeyi sağlar.',
    emoji: '💰',
    accent: '#FFD60A',
    flowIds: ['flow_economy'],
  },
  {
    id: 'poll-announcements',
    title: 'Anket & Oylama (/anket)',
    subtitle: 'Tek komutla Discord’da çoktan seçmeli topluluk anketi başlatır.',
    emoji: '📊',
    accent: '#5E5CE6',
    flowIds: ['flow_poll'],
  },
  {
    id: 'ai-mcp-assistant',
    title: 'AI & MCP Asistan (@bot)',
    subtitle: 'Bot etiketlendiğinde seçili Yapay Zeka + MCP kartuşlarıyla cevap verir.',
    emoji: '🧠',
    accent: '#BF5AF2',
    flowIds: ['flow_ai_assistant'],
  },
];

export const DEFAULT_AI_PROVIDERS: AiProviderConfig[] = [
  {
    id: 'ai_ollama_local',
    name: 'Ollama (Yerel Ücretsiz AI)',
    kind: 'ollama',
    model: 'qwen2.5:7b',
    baseUrl: 'http://127.0.0.1:11434',
    enabled: true,
    isDefault: true,
  },
  {
    id: 'ai_openai',
    name: 'OpenAI (GPT-4o Mini)',
    kind: 'openai',
    model: 'gpt-4o-mini',
    baseUrl: 'https://api.openai.com/v1',
    enabled: false,
    isDefault: false,
    secretKeyName: 'ai_key_openai',
  },
  {
    id: 'ai_anthropic',
    name: 'Anthropic (Claude 3.7 Sonnet)',
    kind: 'anthropic',
    model: 'claude-3-7-sonnet-latest',
    baseUrl: 'https://api.anthropic.com/v1',
    enabled: false,
    isDefault: false,
    secretKeyName: 'ai_key_anthropic',
  },
  {
    id: 'ai_gemini',
    name: 'Google Gemini (2.5 Flash)',
    kind: 'gemini',
    model: 'gemini-2.5-flash',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    enabled: false,
    isDefault: false,
    secretKeyName: 'ai_key_gemini',
  },
];

export const PRESET_MCP_CARTRIDGES: McpServerConfig[] = [
  {
    id: 'mcp_fetch',
    name: 'Web Okuyucu & Araştırma',
    description: 'Web sitelerini okuyup Discord’da özetler.',
    emoji: '🌐',
    transport: 'stdio',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-fetch'],
    guardrail: 'auto_run',
    enabled: false,
  },
  {
    id: 'mcp_filesystem',
    name: 'Sunucu Bilgi Bankası (Dosyalar)',
    description: 'Belirlediğin klasördeki kuralları ve dökümanları okuyup cevaplar.',
    emoji: '📚',
    transport: 'stdio',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-filesystem', '~/Documents'],
    guardrail: 'auto_run',
    enabled: false,
  },
  {
    id: 'mcp_memory',
    name: 'Kalıcı AI Hafıza Grafiği',
    description: 'Üyeler ve sunucu olayları hakkında uzun süreli hafıza tutar.',
    emoji: '🧬',
    transport: 'stdio',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-memory'],
    guardrail: 'auto_run',
    enabled: false,
  },
  {
    id: 'mcp_github',
    name: 'GitHub Proje Asistanı',
    description: 'Repo, Issue ve PR bilgilerini Discord’a taşır.',
    emoji: '🐙',
    transport: 'stdio',
    command: 'npx',
    args: ['-y', '@modelcontextprotocol/server-github'],
    guardrail: 'moderator_approval',
    enabled: false,
  },
];

export const DEFAULT_FLOWS: BotFlow[] = [
  {
    id: 'flow_welcome',
    name: 'Hoş Geldin Kartı',
    description: 'Sunucuya yeni üye katıldığında butonlu karşılama kartı gönderir.',
    cartridgeId: 'welcome-roles',
    enabled: true,
    nodes: [
      {
        id: 'w1',
        type: 'gameCard',
        position: { x: 80, y: 140 },
        data: { typeId: 'trigger.member_join', label: 'Yeni Üye Katıldığında', config: {} },
      },
      {
        id: 'w2',
        type: 'gameCard',
        position: { x: 420, y: 140 },
        data: {
          typeId: 'action.send_embed',
          label: 'Karşılama Kartı Gönder',
          config: {
            title: 'Hoş Geldin {user}! 🎉',
            description:
              'Aramıza katıldığın için çok mutluyuz. Aşağıdaki butonlara tıklayarak hemen rolünü seçebilirsin!',
            color: '#30D158',
            footer: 'Bilge Baykuş • Başlangıç Rehberi',
            buttons: [
              { id: 'btn_oyuncu', label: '🎮 Oyuncu Rolü Al', style: 'primary' },
              { id: 'btn_tasarimci', label: '🎨 Tasarımcı Rolü Al', style: 'success' },
            ],
          },
        },
      },
    ],
    edges: [{ id: 'we1', source: 'w1', sourceHandle: 'exec', target: 'w2', targetHandle: 'exec' }],
  },
  {
    id: 'flow_btn_oyuncu',
    name: 'Buton: Oyuncu Rolü',
    description: 'Oyuncu butonuna tıklandığında rol verir.',
    cartridgeId: 'welcome-roles',
    enabled: true,
    nodes: [
      {
        id: 'bo1',
        type: 'gameCard',
        position: { x: 60, y: 140 },
        data: { typeId: 'trigger.button_click', label: 'Butona Tıklandığında', config: { buttonId: 'btn_oyuncu' } },
      },
      {
        id: 'bo2',
        type: 'gameCard',
        position: { x: 380, y: 140 },
        data: { typeId: 'action.assign_role', label: 'Oyuncu Rolü Ver', config: { roleName: 'Oyuncu' } },
      },
      {
        id: 'bo3',
        type: 'gameCard',
        position: { x: 700, y: 140 },
        data: {
          typeId: 'action.reply_text',
          label: 'Onay Mesajı Yaz',
          config: { text: '🎮 Harika {user}! **Oyuncu** rolün başarıyla tanımlandı.' },
        },
      },
    ],
    edges: [
      { id: 'boe1', source: 'bo1', sourceHandle: 'exec', target: 'bo2', targetHandle: 'exec' },
      { id: 'boe2', source: 'bo2', sourceHandle: 'exec', target: 'bo3', targetHandle: 'exec' },
    ],
  },
  {
    id: 'flow_btn_tasarimci',
    name: 'Buton: Tasarımcı Rolü',
    description: 'Tasarımcı butonuna tıklandığında rol verir.',
    cartridgeId: 'welcome-roles',
    enabled: true,
    nodes: [
      {
        id: 'bt1',
        type: 'gameCard',
        position: { x: 60, y: 140 },
        data: { typeId: 'trigger.button_click', label: 'Butona Tıklandığında', config: { buttonId: 'btn_tasarimci' } },
      },
      {
        id: 'bt2',
        type: 'gameCard',
        position: { x: 380, y: 140 },
        data: { typeId: 'action.assign_role', label: 'Tasarımcı Rolü Ver', config: { roleName: 'Tasarımcı' } },
      },
      {
        id: 'bt3',
        type: 'gameCard',
        position: { x: 700, y: 140 },
        data: {
          typeId: 'action.reply_text',
          label: 'Onay Mesajı Yaz',
          config: { text: '🎨 Süper {user}! **Tasarımcı** rolün artık aktif.' },
        },
      },
    ],
    edges: [
      { id: 'bte1', source: 'bt1', sourceHandle: 'exec', target: 'bt2', targetHandle: 'exec' },
      { id: 'bte2', source: 'bt2', sourceHandle: 'exec', target: 'bt3', targetHandle: 'exec' },
    ],
  },
  {
    id: 'flow_dice',
    name: 'Şanslı Zar (/zar)',
    description: '/zar komutuyla şans oyunu oynatır ve kazanana XP verir.',
    cartridgeId: 'dice-minigame',
    enabled: true,
    nodes: [
      {
        id: 'd1',
        type: 'gameCard',
        position: { x: 40, y: 180 },
        data: {
          typeId: 'trigger.slash_command',
          label: '/zar Komutu',
          config: { commandName: 'zar', description: 'Şansını dene ve XP kazan!' },
        },
      },
      {
        id: 'd2',
        type: 'gameCard',
        position: { x: 340, y: 180 },
        data: { typeId: 'logic.random_chance', label: '%50 Kazanma Şansı', config: { percent: 50 } },
      },
      {
        id: 'd3',
        type: 'gameCard',
        position: { x: 660, y: 70 },
        data: { typeId: 'memory.add_xp', label: '+50 XP Ödülü', config: { amount: 50 } },
      },
      {
        id: 'd4',
        type: 'gameCard',
        position: { x: 960, y: 70 },
        data: {
          typeId: 'action.send_embed',
          label: 'Kazandın Kartı',
          config: {
            title: '🎲 Altın Zar Geldi!',
            description: 'Tebrikler {user}! Şans senden yana, tam **+50 XP** kazandın. (Toplam: {xp} XP)',
            color: '#FF9F0A',
            footer: 'Seviye {level}',
            buttons: [],
          },
        },
      },
      {
        id: 'd5',
        type: 'gameCard',
        position: { x: 660, y: 290 },
        data: {
          typeId: 'action.reply_text',
          label: 'Teselli Mesajı',
          config: { text: '🎲 Ah be {user}, bu sefer zar 2 geldi. Tekrar `/zar` atmayı dene!' },
        },
      },
    ],
    edges: [
      { id: 'de1', source: 'd1', sourceHandle: 'exec', target: 'd2', targetHandle: 'exec' },
      { id: 'de2', source: 'd2', sourceHandle: 'true', target: 'd3', targetHandle: 'exec' },
      { id: 'de3', source: 'd3', sourceHandle: 'exec', target: 'd4', targetHandle: 'exec' },
      { id: 'de4', source: 'd2', sourceHandle: 'false', target: 'd5', targetHandle: 'exec' },
    ],
  },
  {
    id: 'flow_leaderboard',
    name: 'Liderlik Tablosu (/liderlik)',
    description: 'Sunucunun en aktif üyelerini sıralar.',
    cartridgeId: 'xp-levels',
    enabled: true,
    nodes: [
      {
        id: 'l1',
        type: 'gameCard',
        position: { x: 100, y: 150 },
        data: {
          typeId: 'trigger.slash_command',
          label: '/liderlik Komutu',
          config: { commandName: 'liderlik', description: 'En yüksek XP sıralamasını gör' },
        },
      },
      {
        id: 'l2',
        type: 'gameCard',
        position: { x: 440, y: 150 },
        data: { typeId: 'memory.leaderboard', label: 'Liderlik Tablosu Üret', config: { title: '🏆 Sunucu XP Liderleri' } },
      },
    ],
    edges: [{ id: 'le1', source: 'l1', sourceHandle: 'exec', target: 'l2', targetHandle: 'exec' }],
  },
  {
    id: 'flow_mod_shield',
    name: 'Spam & Küfür Kalkanı',
    description: 'Yasaklı kelimeleri yakalayıp uyarı ve susturma uygular.',
    cartridgeId: 'mod-shield',
    enabled: false,
    nodes: [
      {
        id: 'm1',
        type: 'gameCard',
        position: { x: 60, y: 150 },
        data: { typeId: 'trigger.message_contains', label: 'Mesaj Kontrolü', config: { keyword: '' } },
      },
      {
        id: 'm2',
        type: 'gameCard',
        position: { x: 380, y: 150 },
        data: { typeId: 'logic.profanity_filter', label: 'Kural İhlali Var mı?', config: { bannedWords: 'spam, reklam, küfür' } },
      },
      {
        id: 'm3',
        type: 'gameCard',
        position: { x: 700, y: 80 },
        data: { typeId: 'action.timeout_member', label: '5 Dk Sustur', config: { minutes: 5, reason: 'Yasaklı kelime kullanımı' } },
      },
      {
        id: 'm4',
        type: 'gameCard',
        position: { x: 1000, y: 80 },
        data: {
          typeId: 'action.reply_text',
          label: 'Uyarı Mesajı',
          config: { text: '🛡️ {user}, koruma kalkanı devreye girdi ve 5 dakika susturuldun.' },
        },
      },
    ],
    edges: [
      { id: 'me1', source: 'm1', sourceHandle: 'exec', target: 'm2', targetHandle: 'exec' },
      { id: 'me2', source: 'm2', sourceHandle: 'true', target: 'm3', targetHandle: 'exec' },
      { id: 'me3', source: 'm3', sourceHandle: 'exec', target: 'm4', targetHandle: 'exec' },
    ],
  },
  {
    id: 'flow_ticket',
    name: 'Destek Bileti (/bilet)',
    description: 'Kullanıcı için özel destek bileti kanalı oluşturur.',
    cartridgeId: 'ticket-system',
    enabled: false,
    nodes: [
      {
        id: 'tk1',
        type: 'gameCard',
        position: { x: 80, y: 140 },
        data: { typeId: 'trigger.slash_command', label: '/bilet Komutu', config: { commandName: 'bilet', description: 'Destek bileti aç' } },
      },
      {
        id: 'tk2',
        type: 'gameCard',
        position: { x: 420, y: 140 },
        data: {
          typeId: 'action.create_ticket',
          label: 'Gizli Destek Kanalı Aç',
          config: { prefix: 'bilet', welcomeText: 'Merhaba {user}, destek talebin alındı! Yetkililer birazdan burada olacak.' },
        },
      },
    ],
    edges: [{ id: 'tke1', source: 'tk1', sourceHandle: 'exec', target: 'tk2', targetHandle: 'exec' }],
  },
  {
    id: 'flow_economy',
    name: 'Günlük Altın (/günlük)',
    description: 'Üyelere günlük 100 Altın ödülü verir.',
    cartridgeId: 'economy-shop',
    enabled: false,
    nodes: [
      {
        id: 'ec1',
        type: 'gameCard',
        position: { x: 60, y: 140 },
        data: { typeId: 'trigger.slash_command', label: '/günlük Komutu', config: { commandName: 'günlük', description: 'Günlük 100 Altın ödülünü al' } },
      },
      {
        id: 'ec2',
        type: 'gameCard',
        position: { x: 380, y: 140 },
        data: { typeId: 'memory.economy_add', label: '+100 Altın Ekle', config: { amount: 100 } },
      },
      {
        id: 'ec3',
        type: 'gameCard',
        position: { x: 700, y: 140 },
        data: {
          typeId: 'action.reply_text',
          label: 'Cüzdan Bildirimi',
          config: { text: '💰 {user}, günlük **+100 Altın** hesabına yatırıldı! Güncel bakiye: **{coins} Altın**' },
        },
      },
    ],
    edges: [
      { id: 'ece1', source: 'ec1', sourceHandle: 'exec', target: 'ec2', targetHandle: 'exec' },
      { id: 'ece2', source: 'ec2', sourceHandle: 'exec', target: 'ec3', targetHandle: 'exec' },
    ],
  },
  {
    id: 'flow_poll',
    name: 'Topluluk Anketi (/anket)',
    description: 'Anında oylanabilir Discord anketi başlatır.',
    cartridgeId: 'poll-announcements',
    enabled: false,
    nodes: [
      {
        id: 'pl1',
        type: 'gameCard',
        position: { x: 80, y: 140 },
        data: { typeId: 'trigger.slash_command', label: '/anket Komutu', config: { commandName: 'anket', description: 'Topluluk anketi başlat' } },
      },
      {
        id: 'pl2',
        type: 'gameCard',
        position: { x: 420, y: 140 },
        data: {
          typeId: 'action.create_poll',
          label: 'Anket Oluştur',
          config: { question: 'Bu akşam hangi etkinlik olsun?', options: 'Oyun Gecesi, Film İzleme, Sesli Sohbet' },
        },
      },
    ],
    edges: [{ id: 'ple1', source: 'pl1', sourceHandle: 'exec', target: 'pl2', targetHandle: 'exec' }],
  },
  {
    id: 'flow_ai_assistant',
    name: 'AI & MCP Asistan (@bot)',
    description: 'Bot etiketlendiğinde seçili AI + MCP araçlarıyla akıllı cevap üretir.',
    cartridgeId: 'ai-mcp-assistant',
    enabled: true,
    nodes: [
      {
        id: 'ai1',
        type: 'gameCard',
        position: { x: 80, y: 140 },
        data: { typeId: 'trigger.bot_mentioned', label: 'Bot Etiketlendiğinde (@bot)', config: {} },
      },
      {
        id: 'ai2',
        type: 'gameCard',
        position: { x: 420, y: 140 },
        data: {
          typeId: 'ai.agent_reply',
          label: 'AI Ajan Yanıtla (+ MCP)',
          config: {
            providerId: 'default',
            systemPrompt: 'Sen Bilge Baykuş’sun. Discord topluluk üyelerine sıcakkanlı, net ve kısa Türkçe cevaplar ver.',
            useMcp: true,
          },
        },
      },
    ],
    edges: [{ id: 'aie1', source: 'ai1', sourceHandle: 'exec', target: 'ai2', targetHandle: 'exec' }],
  },
];

export const DEFAULT_BLUEPRINT: BotBlueprint = {
  schemaVersion: '2.0.0',
  character: {
    name: 'Bilge Baykuş',
    avatarEmoji: '🦉',
    accentColor: '#0A84FF',
    persona: 'friendly',
    statusText: '/zar • AI & MCP Aktif',
  },
  equippedCartridges: ['welcome-roles', 'dice-minigame', 'xp-levels', 'ai-mcp-assistant'],
  aiProviders: DEFAULT_AI_PROVIDERS,
  mcpServers: PRESET_MCP_CARTRIDGES,
  flows: DEFAULT_FLOWS,
};

export const INITIAL_MOCK_USERS: MockUser[] = [
  {
    id: 'user_ali',
    name: 'Admin Ali',
    avatarEmoji: '👑',
    badge: 'Sunucu Sahibi',
    roles: ['Yönetici', 'Kurucu'],
    xp: 340,
    level: 4,
    coins: 500,
  },
  {
    id: 'user_zeynep',
    name: 'Yeni Üye Zeynep',
    avatarEmoji: '🆕',
    badge: 'Yeni Katılan',
    roles: [],
    xp: 20,
    level: 1,
    coins: 50,
  },
  {
    id: 'user_berk',
    name: 'Troll Berk',
    avatarEmoji: '😈',
    badge: 'Test Şüphelisi',
    roles: ['Üye'],
    xp: 75,
    level: 1,
    coins: 10,
  },
];

export const INITIAL_QUESTS: QuestItem[] = [
  {
    id: 'quest-sim-dice',
    title: 'İlk Kıvılcım: /zar Dene',
    description: 'Sağdaki Antrenman Arenası’nda /zar butonuna bas ve botun canlı tepkisini izle.',
    rewardBadge: '🎲 Zar Ustası',
    completed: false,
  },
  {
    id: 'quest-welcome-btn',
    title: 'Etkileşim: Üye Katılımı & Rol',
    description: 'Arenada "+ Üye Katıldı" butonuna bas, ardından mesajdaki rol butonuna tıkla.',
    rewardBadge: '🎉 Karşılayıcı',
    completed: false,
  },
  {
    id: 'quest-edit-card',
    title: 'Tasarımcı: Büyü Masasını Aç',
    description: 'Büyü Masası sekmesine geçip bir kartı seç ve sağdaki panelden düzenle.',
    rewardBadge: '✨ Büyücü Çırağı',
    completed: false,
  },
];
