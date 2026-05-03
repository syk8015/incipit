@AGENTS.md

---

# Incipit — AI Constitution v2

This file is the **absolute, non-negotiable constitution** for all development on this project.
Every decision — architecture, UI, naming, code style — must be reconciled against it.
When in doubt, refer here first and act accordingly.

---

## What Incipit Is

**Incipit** (Latin: "It begins here") is a high-end, minimalist **Vibe Coding platform** for non-developers.

Brand slogan: *"가장 정제되고 우아한 시작, 코딩은 이미 완성되어 있습니다."*

The core value proposition is **not** another developer tool.
It is the exact opposite: an experience so refined that users never feel they are touching code.
A non-developer — a founder, a PM, a creative director — opens Incipit and talks to it.
The result appears. That is all.

### Primary audiences (in priority order)
1. **Non-developers and planners** — zero coding knowledge; the core user.
2. **Solo founders and startup PMs** — need polished results fast, no engineering background.
3. **B2B professionals and agencies** — want design quality with lower dev cost; may toggle code editor when needed.

---

## The Three Absolute Rules

These rules override everything else. No exceptions. No "but in this case..."

---

### Rule 1 — Extreme Non-Developer Focus: Hide the Editor

**The code editor is hidden by default and must never be the focal point.**

The canvas UI exposes exactly two things to the user:
- The **chat panel** (left) — where the user speaks as a director, not a developer.
- The **16:9 live preview** (right) — the rendered output, full-width, no visual noise.

The Monaco editor exists for B2B/professional users only. It is behind a toggle (`›`) and collapsed by default (`isEditorOpen: false`). The preview fills the remaining space when the editor is closed.

**Prohibited:**
- Opening the editor by default on any route.
- Surfacing code, file paths, or technical terminology in the primary UI.
- Adding any new UI element that increases perceived complexity for a non-developer.

When writing or reviewing UI code, always ask: *"Would a non-developer find this intimidating?"* If yes, hide it or remove it.

---

### Rule 2 — High-End Architecture: The Bolt.new Pipeline (Non-Negotiable)

**The AI rendering pipeline follows the Bolt.new pattern exactly. No shortcuts.**

The pipeline has three stages and must not be changed:

```
User message
    ↓
Claude 3.5 Sonnet (claude-sonnet-4-6)
    ↓  streams XML Artifacts
<boltArtifact id="update" title="...">
  <boltAction type="file" filePath="index.jsx">
    [COMPLETE JSX — no placeholders, no truncation]
  </boltAction>
</boltArtifact>
    ↓  real-time streaming parser (regex on <boltAction> content)
WebContainer (browser-side Node.js)
    ↓  wc.mount({ "index.html": { file: { contents: wrapJSX(code) } } })
iframe (live preview — 16:9)
```

**Invariants of the pipeline:**

| Constraint | Rule |
|---|---|
| AI model | Always `claude-sonnet-4-6` via `@ai-sdk/anthropic` |
| Response format | Always `boltArtifact` XML wrapping `boltAction` — never raw text |
| Code completeness | Every `boltAction` must be the full file — no `// ...`, no partial patches |
| WebContainer update | Always `wc.mount()` — never `wc.fs.writeFile()` (causes path mismatches) |
| Preview HTML | Always `wrapJSX(code)` — CDN React 18 + Babel Standalone; never raw JSX |
| Server response | Always `result.toTextStreamResponse()` paired with `TextStreamChatTransport` |
| File path | Always `index.jsx` unless user explicitly requests otherwise |
| Runtime | No import statements in generated code; use `React.useState`, `React.useEffect`, etc. |

The system prompt in `app/api/chat/route.ts` enforces all of the above.
**Do not weaken the system prompt constraints.**

---

### Rule 3 — Serverless Infrastructure: Vercel + Supabase Only

**The deployment target is Vercel + Supabase. No other infrastructure is permitted.**

| Layer | Technology | Why |
|---|---|---|
| Web & API hosting | Vercel (Next.js App Router) | Zero-config, edge-ready, serverless — 24/7 with no ops |
| Database | Supabase (PostgreSQL) | Managed Postgres with realtime and auth built-in |
| AI API | Anthropic via `@ai-sdk/anthropic` | Server-side only; key never exposed to browser |
| Auth (future) | Supabase Auth | Already in the stack; no additional service |
| File storage (future) | Supabase Storage | Same reason |

**Prohibited:**
- AWS, GCP, Azure, Railway, Render, or any other cloud provider.
- Self-managed servers, Docker containers, or persistent VMs.
- Any service that requires 24/7 manual monitoring to stay online.

Env vars live in `.env.local` (gitignored). The pattern is documented in `.env.example`.
`ANTHROPIC_API_KEY` is server-side only — no `NEXT_PUBLIC_` prefix.

---

## UI/UX Design Constitution

### Incipit Aesthetic
- **Color:** Near-black `#0a0a0a` on near-white `#fafafa`. Zero decorative color.
- **Typography:** System fonts (`-apple-system`, `BlinkMacSystemFont`, `"Segoe UI"`) unless a specific font is required. Generous letter-spacing on labels and caps.
- **Space:** Generous padding and negative space always win over density.
- **Motion:** Framer Motion with ease `[0.16, 1, 0.3, 1]` (expo-out) for all transitions. Duration 0.4–0.9s. Never jarring.
- **Lines:** 1px borders (`border-line-soft`) only. No drop shadows. No gradients unless explicitly requested.

### What is locked — never touch without explicit user instruction
All visual and motion code is locked. This includes:
- Layout proportions, padding, font sizes, color values.
- Framer Motion variants, durations, easing arrays.
- `AnimatePresence`, `layoutId`, and stagger configurations.
- The 3-panel canvas structure (chat / editor / preview).
- The hub gallery grid and category tab underline animation.
- The landing page scroll CTA animation.

**If the user does not explicitly ask for a visual change, do not make one.**
A bug fix does not justify reformatting nearby JSX.
A new feature does not justify adjusting existing spacing.

---

## Technical Stack Reference

| Concern | Package | Notes |
|---|---|---|
| Framework | `next` 16.x, App Router | `searchParams` is `Promise<>` — always `await` |
| Styling | Tailwind CSS v4 | Config lives in `globals.css` `@theme` block — no `tailwind.config.ts` |
| Animation | `framer-motion` | `AnimatePresence`, `motion`, `layoutId` |
| Editor | `@monaco-editor/react` | SSR disabled via `next/dynamic`; custom `incipit-light` theme |
| WebContainer | `@webcontainer/api ^1.6.1` | Requires COOP `same-origin` + COEP `require-corp` on all routes |
| AI streaming | `ai` (Vercel AI SDK v6) | `streamText`, `toTextStreamResponse`, `convertToModelMessages` |
| AI client | `@ai-sdk/react` | `useChat` with `TextStreamChatTransport`; `sendMessage` not `append` |
| AI provider | `@ai-sdk/anthropic` | `anthropic("claude-sonnet-4-6")` |
| Database | `@supabase/supabase-js` | Singleton in `lib/supabase.ts` |
| Fonts | `next/font/google` | Inter, Space Grotesk, Geist Mono — exposed as CSS vars |

### Next.js v6 SDK API — Critical Gotchas
- `useChat` returns `{ messages, sendMessage, status }` — **not** `{ append, isLoading, input }`.
- `messages` are `UIMessage[]` with `.parts` array — **not** `.content` string.
- Extract text: `msg.parts.filter(p => p.type === "text").map(p => p.text).join("")`
- Server route receives `UIMessage[]` — use `await convertToModelMessages(messages)` before passing to `streamText`.
- `status`: `"submitted" | "streaming" | "ready" | "error"` — loading = `status === "submitted" || status === "streaming"`.
- Transport: `TextStreamChatTransport({ api: "/api/chat" })` paired with `toTextStreamResponse()` on the server.

### WebContainer — Critical Rules
- **One boot per tab.** Singleton in `lib/webcontainer.ts`. Never call `WebContainer.boot()` directly.
- **Server URL survives remounts.** `setServerUrl()` / `getServerUrl()` in `lib/webcontainer.ts` persist the preview URL across HMR and re-navigation. Always check `getServerUrl()` before spawning a new server.
- **File updates via `wc.mount()`** — not `wc.fs.writeFile()`.
- **COOP/COEP headers** are set in `next.config.ts` for all routes. Do not remove them.
- **Debounce** editor → WebContainer writes at 400ms. Debounce streaming → WebContainer updates at 500ms.

---

## Project File Map

```
app/
  page.tsx                  Landing page (server component → LandingScene client)
  layout.tsx                Font loading (Inter, Space Grotesk, Geist Mono)
  globals.css               Tailwind v4 @theme tokens (all design tokens live here)
  hub/page.tsx              Template hub — Supabase fetch, category filter, card grid
  canvas/
    page.tsx                Server component — awaits searchParams, redirects if no template
    CanvasBootstrap.tsx     Boots WebContainer + fetches initial_code in parallel
    CanvasClient.tsx        3-panel UI: chat (useChat) / editor (Monaco) / preview (iframe)
  api/
    chat/route.ts           POST /api/chat — streamText via Anthropic, returns text stream
  components/
    LandingScene.tsx        Landing scroll/CTA animation (client)
    Editor.tsx              Monaco editor with incipit-light theme (client, SSR disabled)
lib/
  supabase.ts               Supabase singleton client
  webcontainer.ts           WebContainer singleton + server URL cache
```

---

## Phase 2: Production & Polish — Backlog

These items are **confirmed, planned features** to be implemented after Phase 1 is complete.
Do not implement any of these until explicitly instructed. Record them here so they are never lost.

### 1. Authentication & Data Persistence
- Integrate **Supabase Auth** for user login / registration flows.
- Implement real-time database saving for user projects so editor changes persist across page reloads.
- Each project tied to a user row; canvas loads last saved `initial_code` on return visit.

### 2. Monetization
- Integrate **Stripe** for Free / Pro subscription tiers (per PRD v2 pricing: Free / Pro $20–30 / Professional $99+).
- Gate premium templates and code-download behind Pro tier check.

### 3. Landing Page (`/`) — Scroll-Linked Animations (Framer Motion)
- Use `useScroll` + `useTransform` to bind animations to scroll progress (not time).
- Logo moves up and **pins** as user scrolls down.
- CTA button scales up smoothly on scroll progress.
- Incipit slogan fades in faintly at the bottom of the scroll range.
- **Constraint:** Do not change any existing color, font, or spacing values. Motion only.

### 4. Template Hub (`/hub`) — Apple-Style Hover UX (Framer Motion)
- **Remove** the current `hover:bg-foreground/[0.025]` background-color hover (looks harsh in dark mode).
- On card hover: hovered card scales **up** slightly; surrounding cards scale **down** slightly — simultaneous, smooth.
- Implement via `whileHover` on the grid container or individual cards with shared layout state.
- **Constraint:** Do not change card content, grid layout, or border styling.

### 5. Internationalization (i18n)
- Add dual-language support: **English** and **Korean**.
- Use Next.js built-in i18n routing or `next-intl` (decide at implementation time).
- All UI strings extracted to locale files; default locale is Korean.

---

## Phase 3: Scale-up & Community — Backlog

These items are **confirmed, planned features** for after Phase 2 is complete.
Do not implement any of these until explicitly instructed. Record them here so they are never lost.

### 1. Typora-style Scroll-telling Landing Page
- Replace the simple scroll CTA with a rich, interactive storytelling section that explains the editor's core strengths (e.g., Vibe Coding).
- Display a video or high-quality image of the Incipit workspace.
- Copy: `"수백가지의 생각들이 모인 곳. [지금 들어가기]"`
- Inspired by Typora's marketing page — content reveals as the user scrolls, section by section.

### 2. Template Hub Community Features
- Transform the static hub into an active community hub.
- Add: **view counts**, **likes**, **comments** per template card.
- Add sorting/filtering by **popularity** (most liked, most viewed, trending).

### 3. User Showcase / Gallery
- Dedicated page (`/showcase` or `/gallery`) where users can **publish and share** their fully customized Incipit projects.
- Users can browse, boast, and discover what others have built.
- Requires auth (Phase 2) as a prerequisite — each published project is tied to a user account.

---

## Development Workflow Rules

1. **Read before writing.** Never modify a file you haven't read in the current session.
2. **Surgical edits only.** Change only what is needed. Do not reformat, rename, or "clean up" surrounding code.
3. **No unsolicited improvements.** Do not add error handling, logging, comments, or abstractions that weren't asked for.
4. **TypeScript strict.** Run `npx tsc --noEmit` after every non-trivial change. Fix all errors before proceeding.
5. **Build check.** Run `npx next build` before declaring any task complete.
6. **Verify, don't assume.** If a package API, type, or behavior is uncertain, read the actual source in `node_modules/` before writing code.
