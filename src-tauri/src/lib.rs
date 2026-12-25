use serde::Serialize;
use std::collections::HashMap;
use std::path::PathBuf;
use std::process::Stdio;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager, State};
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::{Child, Command};

const KEYCHAIN_SERVICE: &str = "com.cordcraft.discord-token";
const KEYCHAIN_SECRETS_SERVICE: &str = "com.cordcraft.secrets";
const KEYCHAIN_ACCOUNT: &str = "default-bot";

struct BotProcessState {
    child: Mutex<Option<Child>>,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct BotRuntimeEvent {
    #[serde(rename = "type")]
    event_type: String,
    message: String,
    bot_tag: Option<String>,
}

#[derive(Clone, Serialize)]
struct ImportedClaudeMcp {
    name: String,
    command: String,
    args: Vec<String>,
}

fn app_support_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Uygulama veri dizini alınamadı: {e}"))?;
    std::fs::create_dir_all(&dir).map_err(|e| format!("Dizin oluşturulamadı: {e}"))?;
    Ok(dir)
}

fn read_keychain(service: &str, account: &str) -> Result<String, String> {
    let output = std::process::Command::new("/usr/bin/security")
        .args(["find-generic-password", "-s", service, "-a", account, "-w"])
        .output()
        .map_err(|e| format!("Keychain erişim hatası: {e}"))?;
    if !output.status.success() {
        return Err("Keychain kaydı bulunamadı.".into());
    }
    let val = String::from_utf8_lossy(&output.stdout).trim().to_string();
    if val.is_empty() {
        return Err("Keychain kaydı boş.".into());
    }
    Ok(val)
}

fn write_keychain(service: &str, account: &str, val: &str) -> Result<(), String> {
    let trimmed = val.trim();
    if trimmed.is_empty() {
        return Err("Değer boş olamaz.".into());
    }
    let status = std::process::Command::new("/usr/bin/security")
        .args(["add-generic-password", "-U", "-s", service, "-a", account, "-w", trimmed])
        .status()
        .map_err(|e| format!("Keychain kayıt hatası: {e}"))?;
    if !status.success() {
        return Err("Keychain kaydı başarısız.".into());
    }
    Ok(())
}

#[tauri::command]
fn save_bot_token(token: String) -> Result<(), String> {
    write_keychain(KEYCHAIN_SERVICE, KEYCHAIN_ACCOUNT, &token)
}

#[tauri::command]
fn has_bot_token() -> bool {
    read_keychain(KEYCHAIN_SERVICE, KEYCHAIN_ACCOUNT).is_ok()
}

#[tauri::command]
fn delete_bot_token() -> Result<(), String> {
    let _ = std::process::Command::new("/usr/bin/security")
        .args(["delete-generic-password", "-s", KEYCHAIN_SERVICE, "-a", KEYCHAIN_ACCOUNT])
        .status();
    Ok(())
}

#[tauri::command]
fn save_secret(key_name: String, value: String) -> Result<(), String> {
    write_keychain(KEYCHAIN_SECRETS_SERVICE, &key_name, &value)
}

#[tauri::command]
fn has_secret(key_name: String) -> bool {
    read_keychain(KEYCHAIN_SECRETS_SERVICE, &key_name).is_ok()
}

#[tauri::command]
fn delete_secret(key_name: String) -> Result<(), String> {
    let _ = std::process::Command::new("/usr/bin/security")
        .args(["delete-generic-password", "-s", KEYCHAIN_SECRETS_SERVICE, "-a", &key_name])
        .status();
    Ok(())
}

#[tauri::command]
async fn ai_http_request(
    url: String,
    method: String,
    headers: HashMap<String, String>,
    body: String,
    secret_key_name: Option<String>,
    auth_header_name: Option<String>,
    auth_prefix: Option<String>,
) -> Result<String, String> {
    let mut cmd = Command::new("/usr/bin/curl");
    cmd.args(["-sS", "-X", &method, &url]);

    for (k, v) in headers {
        cmd.arg("-H").arg(format!("{k}: {v}"));
    }

    if let Some(key_name) = secret_key_name {
        if !key_name.is_empty() {
            if let Ok(secret) = read_keychain(KEYCHAIN_SECRETS_SERVICE, &key_name) {
                let h_name = auth_header_name.unwrap_or_else(|| "Authorization".into());
                let prefix = auth_prefix.unwrap_or_default();
                cmd.arg("-H").arg(format!("{h_name}: {prefix}{secret}"));
            }
        }
    }

    if !body.is_empty() {
        cmd.arg("-d").arg(&body);
    }

    let output = cmd
        .output()
        .await
        .map_err(|e| format!("AI HTTP isteği başarısız: {e}"))?;

    if !output.status.success() {
        let err = String::from_utf8_lossy(&output.stderr).to_string();
        return Err(format!("Bağlantı hatası: {err}"));
    }
    Ok(String::from_utf8_lossy(&output.stdout).to_string())
}

#[tauri::command]
fn import_claude_mcps() -> Vec<ImportedClaudeMcp> {
    let home = std::env::var("HOME").unwrap_or_default();
    let cfg_path = PathBuf::from(home)
        .join("Library")
        .join("Application Support")
        .join("Claude")
        .join("claude_desktop_config.json");
    if !cfg_path.exists() {
        return vec![];
    }
    let Ok(raw) = std::fs::read_to_string(&cfg_path) else {
        return vec![];
    };
    let Ok(val) = serde_json::from_str::<serde_json::Value>(&raw) else {
        return vec![];
    };
    let Some(obj) = val.get("mcpServers").and_then(|v| v.as_object()) else {
        return vec![];
    };

    let mut out = Vec::new();
    for (name, cfg) in obj {
        if let Some(command) = cfg.get("command").and_then(|v| v.as_str()) {
            let args = cfg
                .get("args")
                .and_then(|v| v.as_array())
                .map(|arr| {
                    arr.iter()
                        .filter_map(|x| x.as_str().map(|s| s.to_string()))
                        .collect()
                })
                .unwrap_or_default();
            out.push(ImportedClaudeMcp {
                name: name.clone(),
                command: command.to_string(),
                args,
            });
        }
    }
    out
}

#[tauri::command]
fn save_blueprint(app: AppHandle, blueprint_json: String) -> Result<(), String> {
    let path = app_support_dir(&app)?.join("blueprint.json");
    std::fs::write(&path, blueprint_json).map_err(|e| format!("Blueprint kaydedilemedi: {e}"))
}

#[tauri::command]
fn load_blueprint(app: AppHandle) -> Result<Option<String>, String> {
    let path = app_support_dir(&app)?.join("blueprint.json");
    if !path.exists() {
        return Ok(None);
    }
    let content = std::fs::read_to_string(&path).map_err(|e| format!("Blueprint okunamadı: {e}"))?;
    Ok(Some(content))
}

fn resolve_runner_script() -> Result<PathBuf, String> {
    let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    if let Some(p) = manifest_dir.parent().map(|p| p.join("bot-runner").join("runner.mjs")) {
        if p.exists() {
            return Ok(p);
        }
    }
    Err("bot-runner/runner.mjs bulunamadı.".into())
}

fn collect_ai_secrets_json(blueprint_path: &PathBuf) -> String {
    let mut map = HashMap::new();
    if let Ok(raw) = std::fs::read_to_string(blueprint_path) {
        if let Ok(val) = serde_json::from_str::<serde_json::Value>(&raw) {
            if let Some(providers) = val.get("aiProviders").and_then(|v| v.as_array()) {
                for p in providers {
                    if let Some(key_name) = p.get("secretKeyName").and_then(|v| v.as_str()) {
                        if let Ok(secret) = read_keychain(KEYCHAIN_SECRETS_SERVICE, key_name) {
                            map.insert(key_name.to_string(), secret);
                        }
                    }
                }
            }
        }
    }
    serde_json::to_string(&map).unwrap_or_else(|_| "{}".into())
}

fn resolve_node_binary() -> String {
    for candidate in ["/opt/homebrew/bin/node", "/usr/local/bin/node", "/usr/bin/node"] {
        if PathBuf::from(candidate).exists() {
            return candidate.to_string();
        }
    }
    "node".to_string()
}

#[tauri::command]
async fn start_bot(app: AppHandle, state: State<'_, BotProcessState>) -> Result<(), String> {
    let token = read_keychain(KEYCHAIN_SERVICE, KEYCHAIN_ACCOUNT)?;
    let blueprint_path = app_support_dir(&app)?.join("blueprint.json");
    if !blueprint_path.exists() {
        return Err("Önce bot şablonu kaydedilmeli.".into());
    }
    let runner_script = resolve_runner_script()?;
    let secrets_json = collect_ai_secrets_json(&blueprint_path);
    let node_bin = resolve_node_binary();
    let current_path = std::env::var("PATH").unwrap_or_else(|_| "/usr/bin:/bin:/usr/sbin:/sbin".into());
    let enriched_path = format!("/opt/homebrew/bin:/usr/local/bin:{current_path}");

    {
        let mut guard = state.child.lock().map_err(|_| "Kilit hatası")?;
        if let Some(mut old) = guard.take() {
            let _ = old.start_kill();
        }
    }

    let mut child = Command::new(&node_bin)
        .arg(&runner_script)
        .env("PATH", enriched_path)
        .env("DISCORD_BOT_TOKEN", token)
        .env("CORDCRAFT_BLUEPRINT_PATH", &blueprint_path)
        .env("CORDCRAFT_AI_SECRETS_JSON", secrets_json)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(|e| format!("Node.js bot süreci başlatılamadı ({node_bin}): {e}"))?;

    let stdout = child.stdout.take();
    let stderr = child.stderr.take();

    {
        let mut guard = state.child.lock().map_err(|_| "Kilit hatası")?;
        *guard = Some(child);
    }

    if let Some(out) = stdout {
        let app_handle = app.clone();
        tauri::async_runtime::spawn(async move {
            let mut lines = BufReader::new(out).lines();
            while let Ok(Some(line)) = lines.next_line().await {
                if let Ok(val) = serde_json::from_str::<serde_json::Value>(&line) {
                    let event_type = val.get("type").and_then(|v| v.as_str()).unwrap_or("log").to_string();
                    let message = val.get("message").and_then(|v| v.as_str()).unwrap_or(&line).to_string();
                    let bot_tag = val.get("botTag").and_then(|v| v.as_str()).map(|s| s.to_string());
                    let _ = app_handle.emit("bot-event", BotRuntimeEvent { event_type, message, bot_tag });
                } else {
                    let _ = app_handle.emit("bot-event", BotRuntimeEvent { event_type: "log".into(), message: line, bot_tag: None });
                }
            }
            let _ = app_handle.emit("bot-event", BotRuntimeEvent { event_type: "stopped".into(), message: "Bot süreci sonlandı.".into(), bot_tag: None });
        });
    }

    if let Some(err) = stderr {
        let app_handle = app.clone();
        tauri::async_runtime::spawn(async move {
            let mut lines = BufReader::new(err).lines();
            while let Ok(Some(line)) = lines.next_line().await {
                let event_type = if line.contains("DeprecationWarning") || line.contains("trace-deprecation") {
                    "warn"
                } else {
                    "error"
                };
                let _ = app_handle.emit("bot-event", BotRuntimeEvent { event_type: event_type.into(), message: line, bot_tag: None });
            }
        });
    }

    Ok(())
}

#[tauri::command]
async fn stop_bot(state: State<'_, BotProcessState>) -> Result<(), String> {
    let mut guard = state.child.lock().map_err(|_| "Kilit hatası")?;
    if let Some(mut child) = guard.take() {
        let _ = child.start_kill();
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(BotProcessState {
            child: Mutex::new(None),
        })
        .invoke_handler(tauri::generate_handler![
            save_bot_token,
            has_bot_token,
            delete_bot_token,
            save_secret,
            has_secret,
            delete_secret,
            ai_http_request,
            import_claude_mcps,
            save_blueprint,
            load_blueprint,
            start_bot,
            stop_bot
        ])
        .run(tauri::generate_context!())
        .expect("CordCraft başlatılırken hata oluştu");
}
