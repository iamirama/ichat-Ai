# MCP AI Workspace

<div align="center">

### Premium AI Workspace with MCP Tools • Free Model Discovery • Persian-First UX

<br/>

[![Live Demo](https://img.shields.io/badge/🚀_Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](YOUR_VERCEL_LINK_HERE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-Private-red?style=for-the-badge)](#)

<br/>

**A production-oriented AI workspace focused on real MCP connectivity, free model discovery, OpenRouter, file handling and excellent Persian conversational experience.**

</div>

---

## 🔗 Live Demo

> ⚠️ **Replace this link after deploying to Vercel**

```
https://YOUR_VERCEL_LINK_HERE
```

[![Open Live App](https://img.shields.io/badge/Open_Live_App-→-111111?style=for-the-badge&logo=vercel)](YOUR_VERCEL_LINK_HERE)

---

## ✨ What is this?

MCP AI Workspace is a **modern, minimalist web application** that brings together:

| Feature | Description |
|---------|-------------|
| 🧠 **Free Model Discovery** | Automatically discovers free AI models from public catalogs (no API key required to browse) |
| 🔌 **OpenRouter Integration** | Dedicated settings page, secure key handling, streaming, free & paid model filtering |
| 🛠️ **MCP Client** | Real Model Context Protocol support (Streamable HTTP, SSE, STDIO via Gateway) |
| 📁 **File Workspace** | Upload any format, Monaco editor, live agent file edits, versioning |
| 🇮🇷 **Persian-First UX** | Correct bidirectional text, RTL/LTR per message, mixed Persian-English support |

> Built with a strict priority order so core features actually work before decorative ones.

---

## 🎨 Design Language

Inspired by premium modern SaaS products:

- Clean white & very light gray backgrounds
- Soft shadows and large rounded cards
- Charcoal / black floating panels
- Subtle green status indicators
- Restrained orange accents
- Generous whitespace
- Smooth micro-interactions
- Fully responsive (mobile + desktop)

---

## 🗂️ Main Sections

```
┌─────────────────────────────────────────────────────────────┐
│  Chat          │  MCP Servers   │  AI Models   │  Files     │
│  ───────────   │  ────────────  │  ─────────   │  ──────    │
│  Conversations │  Connect       │  Free model  │  Upload    │
│  Streaming     │  Discover tools│  discovery   │  Monaco    │
│  Tool cards    │  Execute tools │  OpenRouter  │  Preview   │
│  Attachments   │  Multi-server  │  Default     │  History   │
└─────────────────────────────────────────────────────────────┘
```

+ Separate **OpenRouter** configuration page  
+ **Settings** section

---

## 🚀 Current Status (Priority Roadmap)

| Priority | Area | Status |
|:--------:|------|--------|
| **1** | UI Foundation + Persian/RTL + Free Model Catalog + OpenRouter Settings | ✅ Done |
| **2** | Real Chat + Streaming + Model Switching + Conversation Persistence | ⏳ Next |
| **3** | MCP Gateway + Server Management + Real Tool Calling | ⏳ Planned |
| **4** | File Upload + Parsing + Workspace + Monaco Editor | ⏳ Planned |
| **5** | Security + Testing + Production Deployment | ⏳ Planned |

---

## 🧰 Tech Stack

<div align="center">

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 |
| **UI** | lucide-react · Soft card design system |
| **AI** | OpenRouter API · Free model catalog · Ollama (planned) |
| **MCP** | Official MCP TypeScript SDK · Persistent Node.js Gateway |
| **Database** | Supabase PostgreSQL (planned) |
| **Storage** | Supabase Storage (planned) |
| **Deploy** | Vercel (Frontend) + Railway / Container (MCP Gateway) |

</div>

---

## 📦 Getting Started

### Prerequisites

- Node.js 18+
- npm or pnpm

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/mcp-ai-workspace.git
cd mcp-ai-workspace

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Environment Variables

Create a `.env.local` file (example):

```env
# OpenRouter (optional for browsing free models)
OPENROUTER_API_KEY=

# Supabase (coming in later priorities)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# MCP Gateway URL (coming in Priority 3)
MCP_GATEWAY_URL=
```

---

## 🧠 Free Model Discovery

The application can load the public OpenRouter model catalog **without any API key**:

```
GET https://openrouter.ai/api/v1/models
```

It correctly identifies:

- Genuinely free models (based on pricing metadata)
- Models that still require authentication for inference
- Context window, modalities, tool calling support
- Vision / image capabilities

> **Important**: Free model *discovery* ≠ free model *inference*.  
> The UI clearly communicates this distinction.

---

## 🔐 Security Principles

- API keys are **never** exposed to the browser in production
- Encrypted storage for credentials (planned)
- User data isolation
- MCP endpoint validation + SSRF protection
- File size & MIME validation
- Tool permission controls

---

## 🇮🇷 Persian & Bidirectional Support

The conversation interface correctly handles:

- Pure Persian (RTL)
- Pure English (LTR)
- Mixed Persian + English sentences
- Inline code, URLs, JSON, tool names (always LTR isolated)
- Markdown lists and code blocks

Techniques used:

- `direction: auto`
- `unicode-bidi: plaintext`
- `<bdi>` isolation
- CSS logical properties

---

## 📁 Project Structure

```
mcp-ai-workspace/
├── src/
│   ├── app/
│   │   ├── (app)/
│   │   │   ├── chat/          # Conversation interface
│   │   │   ├── models/        # Free model discovery
│   │   │   ├── openrouter/    # OpenRouter settings
│   │   │   ├── mcp/           # MCP server management
│   │   │   ├── files/         # Workspace & file editor
│   │   │   └── settings/      # App settings
│   │   ├── layout.tsx
│   │   └── globals.css        # Design system
│   ├── components/
│   │   └── layout/            # Sidebar + AppShell
│   └── lib/
│       └── utils.ts
├── public/
├── package.json
└── README.md
```

---

## 🗺️ Roadmap Highlights

- [x] Premium minimalist UI matching design reference
- [x] Free model catalog (no key required to browse)
- [x] OpenRouter dedicated settings page
- [x] Persian-first bidirectional foundation
- [ ] Streaming chat with real models
- [ ] Multi-MCP server support + real tool execution
- [ ] Full file upload pipeline (PDF, Office, images, code, zip…)
- [ ] Monaco-powered workspace with live agent edits
- [ ] Persistent MCP Gateway outside Vercel
- [ ] Supabase auth + storage
- [ ] Production hardening

---

## ⚠️ Important Notes

This is a **work-in-progress** focused on real functionality rather than decorative features.

According to the original specification, the project is only considered complete when all acceptance tests pass (real MCP tool calls, real streaming, real file editing, correct Persian rendering, Vercel + Gateway deployment, etc.).

---

## 📄 License

**Private repository** — All rights reserved.

---

<div align="center">

**Built with focus on real MCP + free models + excellent Persian UX**

<br/>

[![Live Demo](https://img.shields.io/badge/🚀_Open_Live_Demo-000000?style=for-the-badge&logo=vercel&logoColor=white)](YOUR_VERCEL_LINK_HERE)

</div>
