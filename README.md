# CordCraft

**Modern Apple tarzında, kodsuz (no-code) ve çift yönlü AI + MCP destekli macOS Discord Bot Stüdyosu.**  
*(A Modern Apple-styled, no-code macOS Discord Bot Builder with multi-provider AI and bidirectional MCP support.)*

## ✨ Özellikler (Features)

- **🎮 3 Katmanlı Deneyim:**
  - **Karakter & Kartuşlar:** Tek tıkla tak-çalıştır **8 hazır bot kartuşu** (Hoş Geldin & Butonlu Rol, Şanslı Zar, XP & Liderlik, Spam/Küfür Kalkanı, Destek Bileti `/bilet`, Ekonomi `/günlük`, Anket `/anket`, AI & MCP Asistan `@bot`).
  - **Büyü Masası (Görsel Akış Editörü):** `@xyflow/react` üzerinde **42 blok** (Tetikleyiciler, Mantık, XP/Ekonomi/Hafıza, Discord Aksiyonları, AI & MCP) + WYSIWYG Embed & Buton tasarımcısı.
  - **Antrenman Arenası:** Token almadan botu deneyebileceğiniz yerleşik sahte Discord simülatörü (`+ Üye Katıldı`, `/zar`, `/liderlik`, `@Bot Sor`).
- **🧠 Çoklu Yapay Zeka (Multi-AI) & AI Co-Builder:**
  - **Ollama (Yerel Ücretsiz)**, **OpenAI**, **Anthropic (Claude)**, **Google Gemini**, **OpenRouter**, **Groq** ve **Özel OpenAI-Uyumlu URL** desteği.
  - **AI ile Ekle:** Türkçe ne istediğinizi yazın; AI yeni Discord akışını bloklar halinde otomatik üretsin.
- **🔌 Çift Yönlü MCP (Model Context Protocol):**
  - **Bot MCP Kartuşları:** Botunuza Web Okuyucu, Dosya Bilgi Bankası, Kalıcı Hafıza, GitHub veya özel `stdio` / `HTTP` MCP sunucuları bağlayın (`auto_run`, `moderator_approval`, `admin_only` kalkanlarıyla).
  - **CordCraft MCP Server (`bot-runner/mcp-server.mjs`):** Antigravity, Claude Desktop veya Cursor'u doğrudan CordCraft'a bağlayarak botunuza konuşarak özellik ekletin.
- **🔐 Güvenlik:** Discord Bot Token ve AI API anahtarları **macOS Keychain** kasasında şifreli tutulur; hiçbir proje dosyasına veya Git'e yazılmaz.
- **⚡ Gerçek Bot Motoru:** `discord.js` v14 ile otomatik Slash Komut senkronizasyonu ve gereken en az yetki (`permissions`) OAuth2 davet linki hesaplayıcısı.

## 🛠️ Kurulum (Development)

**Gereksinimler:** macOS, Node.js (v18+), Rust & Cargo, Xcode Command Line Tools.

```bash
git clone https://github.com/TunaZpxv/cordcraft.git
cd cordcraft

# Frontend & Tauri bağımlılıkları
npm install

# Discord bot motoru & MCP SDK bağımlılıkları
cd bot-runner && npm install && cd ..

# Geliştirme modunda çalıştır
npm run tauri dev

# macOS .app paketi derle
npm run tauri build -- --bundles app
```

## 🔌 Dış AI Asistanlarını CordCraft'a Bağlama (MCP)

Antigravity / Claude Desktop / Cursor MCP ayarlarınıza ekleyin:

```json
{
  "mcpServers": {
    "cordcraft": {
      "command": "node",
      "args": ["/path/to/cordcraft/bot-runner/mcp-server.mjs"]
    }
  }
}
```

## 📋 Discord Developer Portal Notu

Gerçek botunuzu çalıştırmadan önce Discord Developer Portal → **Bot** sekmesinde kullandığınız özelliklere göre **Message Content Intent** ve **Server Members Intent** anahtarlarını açıp kaydedin.

## 📄 Lisans

[MIT](LICENSE)
