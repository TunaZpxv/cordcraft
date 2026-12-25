<p align="center">
  <img src="docs/hero-banner.jpg" alt="CordCraft — Modern Apple macOS Discord Bot Studio" width="100%" />
</p>

<h1 align="center">CordCraft</h1>

<p align="center">
  <strong>Modern Apple tarzında, kodsuz (no-code) ve çift yönlü AI + MCP destekli macOS Discord Bot Stüdyosu.</strong><br/>
  <em>A Modern Apple-styled, no-code macOS Discord Bot Builder with Multi-AI & bidirectional MCP support.</em>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Platform-macOS-black?style=flat-square&logo=apple" alt="macOS" />
  <img src="https://img.shields.io/badge/Tauri-v2-FFC131?style=flat-square&logo=tauri&logoColor=black" alt="Tauri v2" />
  <img src="https://img.shields.io/badge/Discord.js-v14-5865F2?style=flat-square&logo=discord&logoColor=white" alt="discord.js" />
  <img src="https://img.shields.io/badge/MCP-Ready-BF5AF2?style=flat-square" alt="MCP Ready" />
  <img src="https://img.shields.io/badge/License-MIT-30D158?style=flat-square" alt="MIT License" />
</p>

---

## ⚡ Canlı Akış Önizlemesi (Animated Flow Preview)

<p align="center">
  <img src="docs/flow-demo.svg" alt="CordCraft Live Signal Flow Animation" width="100%" />
</p>

## 🖥️ Uygulama Ekran Görüntüsü (Screenshot)

<p align="center">
  <img src="docs/app-screenshot.png" alt="CordCraft App Screenshot" width="100%" />
</p>

---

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
