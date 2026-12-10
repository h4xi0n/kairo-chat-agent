<div align="center">

![Kairo Hero Banner](docs/images/kairo-banner.jpg)

# Kairo

### *Grounded intelligence, dropped into any app in minutes*

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22.0.0-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![pnpm](https://img.shields.io/badge/pnpm-%3E%3D9.0.0-F69220?style=flat-square&logo=pnpm&logoColor=white)](https://pnpm.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Hono](https://img.shields.io/badge/Hono-REST%20%2B%20SSE-E36002?style=flat-square&logo=hono&logoColor=white)](https://hono.dev/)
[![React](https://img.shields.io/badge/React-Adaptive%20UI-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Web Component](https://img.shields.io/badge/Embed-%3Ckairo--chat%3E%20Shadow%20DOM-7C3AED?style=flat-square)](#3-universal-web-component-kairo-chat)

</div>

---

Kairo is a production-oriented **RAG-AI Agent chatbot boilerplate** built as a TypeScript `pnpm` monorepo. It pairs a zero-trust, citation-grounded Hono retrieval server with an adaptive React workspace, a framework-agnostic Shadow DOM Web Component (`<kairo-chat>`), and built-in healthcare/enterprise safety guardrails.

---

## Live Showcase Preview

![Kairo Live Preview](docs/images/kairo-live-preview.png)

> *Adaptive 3-pane desktop workspace, collapsible session history, real-time SSE streaming with step telemetry, and interactive source-citation inspection — with automatic single-column mobile/PWA fallback and offline replay.*

---

## Why Kairo?

| Capability | What You Get Out of the Box |
|---|---|
| **Adaptive Multi-Surface UI** | Desktop 3-pane layout (`>= 1024px`), tablet layout, and mobile/PWA shell (`< 768px`) with `>= 48x48px` touch targets, bottom-sheet citations, and `localStorage` offline pending queue. |
| **Universal `<kairo-chat>` Embed** | Drop-in Shadow DOM Custom Element (`@kairo/embed`) + `Kairo.init()` imperative API + standalone IIFE bundle (`dist/kairo-embed.iife.js`) for Vue, Svelte, Astro, or plain HTML. |
| **Grounded RAG + Citations** | Chunking, vector retrieval, confidence thresholds (`minConfidence`), and structured SSE citation events (`meta`, `step`, `delta`, `citations`, `done`, `error`). |
| **Enterprise RBAC & ACLs** | Server-side constant-time SHA-256 token verification (`KAIRO_STAFF_TOKEN`, `KAIRO_ADMIN_TOKEN`) and per-document `visibility` (`public`, `internal`, `restricted`) + `allowedRoles` filtering. |
| **Defense-in-Depth Security** | PHI redaction (SSN, MRN, phone, email, DOB) before embedding/prompting, output leakage guard, emergency red-flag triage, and iterative HTML entity-decoding XSS sanitization. |
| **Multi-Provider Ready** | Pluggable LLM and embedding adapters (`openai`, `anthropic`, `gemini`, `ollama`, `nvidia-nim`, and local/offline `mock` fallback) behind a unified `@kairo/server` Hono API. |

---

## Monorepo Architecture

```mermaid
flowchart LR
  subgraph Clients["Client Surfaces"]
    WEB["apps/web\n(Landing + Live Demo + PWA)"]
    REACT["@kairo/react\n(Adaptive 3-Pane & Mobile UI)"]
    EMBED["@kairo/embed\n(&lt;kairo-chat&gt; Shadow DOM + IIFE)"]
  end

  CORE["@kairo/core\n(Schemas, RAG Chunker/Retriever,\nSecurity, SSE Client, Stores)"]

  subgraph Backend["Backend API"]
    SERVER["apps/server\n(Hono REST + SSE, RBAC/ACL,\nVector Store, LLM Adapters)"]
  end

  WEB --> REACT
  WEB --> EMBED
  REACT --> CORE
  EMBED --> REACT
  EMBED --> CORE
  CORE -- "REST + SSE (/api/v1)" --> SERVER
```

| Package / App | Responsibility |
|---|---|
| `packages/core` (`@kairo/core`) | Zod config schemas, RAG chunker/retriever/citations, security (`redactPhi`, `sanitizeMarkdownHtml`, triage, leakage guard), `localStorage` session & pending-queue stores, and SSE client. |
| `packages/react` (`@kairo/react`) | Adaptive `<KairoChat />` UI (Desktop 3-pane, Tablet, Mobile PWA), hooks, accessible panels, design tokens, and CSS. |
| `packages/embed` (`@kairo/embed`) | `<kairo-chat>` Custom Element with open Shadow DOM isolation, `Kairo.init()` imperative API, and IIFE bundle (`@kairo/embed/bundle`). |
| `apps/server` (`@kairo/server`) | Hono REST + SSE server, JSON vector store, `.txt`/`.md`/`.pdf` ingestion, multi-provider LLM adapters, server-side RBAC/ACL, and rate limiting. |
| `apps/web` (`@kairo/web`) | Vite React landing page, live interactive demo (with offline replay fallback), and PWA manifest. |
| `e2e/` | Playwright end-to-end specs covering desktop, mobile, and marketing flows. |

---

## 3-Minute Quickstarts

**Prerequisites:** Node.js `>=22.0.0` and `pnpm` `>=9.0.0`.

### 1. Desktop React (`@kairo/react`)

On viewports `>= 1024px`, `<KairoChat />` renders the 3-pane workspace with a collapsible session sidebar, streaming message thread, and side-panel citation inspector.

```tsx
import '@kairo/react/styles.css';
import { KairoChat } from '@kairo/react';

export function SupportAssistant() {
  return (
    <KairoChat
      config={{
        agentName: 'Kairo',
        apiBaseUrl: '/api/v1',
        modelProvider: 'openai',
        theme: 'dark',
        domainPreset: 'healthcare',
        knowledgeSources: [
          { id: 'docs', title: 'Product Docs', type: 'document' },
        ],
        starterPrompts: ['How do I configure webhook retries?'],
      }}
    />
  );
}
```

### 2. Mobile / PWA (`@kairo/react`)

On viewports `< 768px`, `<KairoChat />` adapts to a single-column stream with a slide-over session drawer, `>= 48x48px` touch targets, bottom-sheet citation inspector, and an offline pending-message queue backed by `localStorage`.

```tsx
import '@kairo/react/styles.css';
import { KairoChat } from '@kairo/react';

// Pair with <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
export function MobileChatShell() {
  return (
    <main style={{ height: '100dvh' }}>
      <KairoChat
        config={{
          agentName: 'Kairo Mobile',
          apiBaseUrl: 'https://api.yourapp.com/api/v1',
          modelProvider: 'anthropic',
          theme: 'system',
          knowledgeSources: [
            { id: 'kb', title: 'Field Manual', type: 'document' },
          ],
        }}
      />
    </main>
  );
}
```

### 3. Universal Web Component (`<kairo-chat>`)

Use `@kairo/embed` in Vue, Svelte, Astro, or plain HTML. `<kairo-chat>` renders inside an open Shadow DOM root with bundled styles for full CSS isolation.

```html
<script type="module">
  import '@kairo/embed';
</script>

<kairo-chat
  agent-name="Kairo"
  endpoint="/api/v1"
  model-provider="gemini"
  domain-preset="healthcare"
  theme="dark"
></kairo-chat>
```

- **Supported attributes:** `endpoint`, `theme`, `title`, `agent-name`, `domain-preset`, `audience`, `auth-token`, `model-provider`, `welcome-message`.
- **Imperative / Script-tag usage:** Call `Kairo.init(config, target, options)` from `@kairo/embed` or load the prebuilt IIFE bundle at `@kairo/embed/bundle` (`dist/kairo-embed.iife.js`).

---

## Enterprise RBAC & Safety

Kairo enforces security boundaries at both the retrieval layer and the UI rendering layer:

- **Zero-Trust Server-Side RBAC (`apps/server/src/middleware/auth.ts`)**: Never trusts client-claimed roles. Resolves caller roles from `Authorization: Bearer <token>` or `X-Kairo-Auth-Token` using constant-time SHA-256 comparison against `KAIRO_STAFF_TOKEN` (`staff`, `patient`) and `KAIRO_ADMIN_TOKEN` (`admin`, `staff`, `patient`). Unauthenticated requests strictly default to `['patient']`.
- **Document `visibility` & ACLs**: Indexed documents support `public`, `internal`, and `restricted` visibility levels plus explicit `allowedRoles`. Both vector retrieval and `GET /api/v1/documents` filter results by the caller's verified roles; unprivileged callers cannot upload `internal` or `restricted` documents.
- **PHI Redaction (`packages/core/src/security/redact.ts`)**: Automatically redacts Protected Health Information (SSN, MRN, phone numbers, email addresses, and labeled DOB) from user messages and conversation history before embedding generation or LLM prompting.
- **XSS Entity-Decoding Sanitization (`packages/core/src/security/sanitize.ts`)**: Strips dangerous paired/void tags and sanitizes URI attributes using iterative HTML entity decoding (`decodeHtmlEntities`) to neutralize obfuscated `javascript:` / `data:` payloads.
- **Leakage Guard, Triage & Rate Limiting**: Scans streamed LLM output to block internal markers, filesystem paths, prompt tags, API secrets, and PHI; detects healthcare red-flag emergencies when `domainPreset` is `'healthcare'`; and enforces per-client rate limiting and bounded SSE timeouts on `/api/v1/chat/*`.

---

## API Endpoints

Base path: `/api/v1` (default server port `8787`, auto-seeds default Kairo docs on first run if the store is empty).

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/health` | Returns `{ ok, provider, indexedDocs, indexedChunks }`. |
| `GET` | `/api/v1/documents` | Lists documents filtered by the caller's verified RBAC roles. |
| `POST` | `/api/v1/documents` | Uploads & indexes JSON or `multipart/form-data` (`.txt`, `.md`, `.pdf`) documents. |
| `DELETE` | `/api/v1/documents/:id` | Deletes an indexed document. |
| `POST` | `/api/v1/chat/stream` | Streams RAG responses over SSE (`meta`, `step`, `delta`, `citations`, `done`, `error`). |

---

## Local Development & Testing

1. Copy `.env.example` to `.env` (or export environment variables in your shell) and configure your LLM provider keys (for example `NVIDIA_API_KEY`, `KAIRO_NIM_MODEL=nvidia/nemotron-3.5-lightning-30b-a3b`, and `KAIRO_NIM_EMBED_MODEL=nvidia/nemotron-3.5-embed-1b` when using `KAIRO_DEFAULT_PROVIDER=nvidia-nim`) along with `KAIRO_STAFF_TOKEN` / `KAIRO_ADMIN_TOKEN`.
2. Install dependencies and run the dev servers or verification suite (Windows PowerShell):

```powershell
# Install workspace dependencies
pnpm.cmd install

# Start the backend RAG server (port 8787)
pnpm.cmd --filter @kairo/server dev

# In a second terminal, start the Vite web app (proxies /api/* to localhost:8787)
pnpm.cmd --filter @kairo/web dev

# Typecheck all packages and apps
pnpm.cmd -r typecheck

# Build all packages and apps (including @kairo/embed IIFE and @kairo/web Vite bundles)
pnpm.cmd -r build

# Run all Vitest unit, integration, and component tests
pnpm.cmd -r test

# Run Playwright E2E tests (install Chromium once if not present)
pnpm.cmd exec playwright install chromium
pnpm.cmd test:e2e
```
