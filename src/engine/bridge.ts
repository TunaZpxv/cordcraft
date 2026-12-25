import type { BotBlueprint, McpServerConfig } from './schema';

const LOCAL_BLUEPRINT_KEY = 'cordcraft.blueprint.v2';
const LOCAL_TOKEN_FLAG_KEY = 'cordcraft.has_token.v1';

export interface BotRuntimeEvent {
  type: 'ready' | 'log' | 'warn' | 'error' | 'stopped';
  message: string;
  botTag?: string;
}

export function isTauriEnvironment(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

async function tauriInvoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<T>(cmd, args);
}

export async function saveBlueprintNative(blueprint: BotBlueprint): Promise<void> {
  const json = JSON.stringify(blueprint, null, 2);
  localStorage.setItem(LOCAL_BLUEPRINT_KEY, json);
  if (isTauriEnvironment()) {
    await tauriInvoke('save_blueprint', { blueprintJson: json });
  }
}

export async function loadBlueprintNative(): Promise<BotBlueprint | null> {
  if (isTauriEnvironment()) {
    try {
      const json = await tauriInvoke<string | null>('load_blueprint');
      if (json) return JSON.parse(json) as BotBlueprint;
    } catch {
      // fallback to localStorage
    }
  }
  const raw = localStorage.getItem(LOCAL_BLUEPRINT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as BotBlueprint;
  } catch {
    return null;
  }
}

export async function saveBotTokenNative(token: string): Promise<void> {
  if (isTauriEnvironment()) {
    await tauriInvoke('save_bot_token', { token });
  } else {
    localStorage.setItem(LOCAL_TOKEN_FLAG_KEY, token.trim() ? '1' : '0');
  }
}

export async function hasBotTokenNative(): Promise<boolean> {
  if (isTauriEnvironment()) {
    return tauriInvoke<boolean>('has_bot_token');
  }
  return localStorage.getItem(LOCAL_TOKEN_FLAG_KEY) === '1';
}

export async function deleteBotTokenNative(): Promise<void> {
  if (isTauriEnvironment()) {
    await tauriInvoke('delete_bot_token');
  } else {
    localStorage.removeItem(LOCAL_TOKEN_FLAG_KEY);
  }
}

// Generic Keychain Secrets (for AI API Keys)
export async function saveSecretNative(keyName: string, value: string): Promise<void> {
  if (isTauriEnvironment()) {
    await tauriInvoke('save_secret', { keyName, value });
  } else {
    localStorage.setItem(`cordcraft.secret.${keyName}`, value.trim() ? '1' : '0');
  }
}

export async function hasSecretNative(keyName: string): Promise<boolean> {
  if (isTauriEnvironment()) {
    return tauriInvoke<boolean>('has_secret', { keyName });
  }
  return localStorage.getItem(`cordcraft.secret.${keyName}`) === '1';
}

export async function deleteSecretNative(keyName: string): Promise<void> {
  if (isTauriEnvironment()) {
    await tauriInvoke('delete_secret', { keyName });
  } else {
    localStorage.removeItem(`cordcraft.secret.${keyName}`);
  }
}

export async function aiHttpRequestNative(params: {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string;
  secretKeyName?: string;
  authHeaderName?: string;
  authPrefix?: string;
}): Promise<string> {
  return tauriInvoke<string>('ai_http_request', params);
}

export async function importClaudeMcpsNative(): Promise<McpServerConfig[]> {
  if (!isTauriEnvironment()) return [];
  const rawList = await tauriInvoke<
    { name: string; command: string; args: string[] }[]
  >('import_claude_mcps');
  return rawList.map((item) => ({
    id: `mcp_claude_${item.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
    name: `${item.name} (Claude’dan)`,
    description: `${item.command} ${(item.args || []).join(' ')}`.slice(0, 70),
    emoji: '🔌',
    transport: 'stdio' as const,
    command: item.command,
    args: item.args || [],
    guardrail: 'auto_run' as const,
    enabled: true,
  }));
}

export async function startRealBotNative(blueprint: BotBlueprint): Promise<void> {
  await saveBlueprintNative(blueprint);
  if (isTauriEnvironment()) {
    await tauriInvoke('start_bot');
  } else {
    throw new Error(
      'Gerçek Discord bağlantısı için macOS uygulamasını (CordCraft.app) kullanmalısın. Tarayıcı önizlemesinde Antrenman Arenası tam çalışır.'
    );
  }
}

export async function stopRealBotNative(): Promise<void> {
  if (isTauriEnvironment()) {
    await tauriInvoke('stop_bot');
  }
}

export async function listenBotEvents(
  handler: (ev: BotRuntimeEvent) => void
): Promise<() => void> {
  if (!isTauriEnvironment()) {
    return () => {};
  }
  const { listen } = await import('@tauri-apps/api/event');
  const unlisten = await listen<BotRuntimeEvent>('bot-event', (event) => {
    handler(event.payload);
  });
  return unlisten;
}
