"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useSearchParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import type { WebContainer } from "@webcontainer/api";
import { useChat } from "@ai-sdk/react";
import { TextStreamChatTransport } from "ai";
import type { UIMessage, TextUIPart } from "ai";
import { setServerUrl, getServerUrl } from "@/lib/webcontainer";

/* Monaco는 브라우저 전용 — SSR 없이 dynamic import */
const Editor = dynamic(() => import("@/app/components/Editor"), { ssr: false });

/* ── Types ── */
type Snapshot = { id: string; label: string; time: string; active: boolean };
type ModelId  = "gemini-2.0-flash" | "claude-sonnet-4-6";

const MODELS: { id: ModelId; label: string }[] = [
  { id: "gemini-2.0-flash",  label: "Gemini Flash" },
  { id: "claude-sonnet-4-6", label: "Sonnet"        },
];

/* ── WebContainer filesystem seed ── */
const INITIAL_HTML = `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <style>
      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: #fafafa;
        color: #0a0a0a;
        padding: 4rem;
      }
      h1 {
        font-size: clamp(2rem, 5vw, 3.5rem);
        font-weight: 500;
        letter-spacing: -0.03em;
        line-height: 1.1;
      }
    </style>
  </head>
  <body>
    <h1>Hello, Incipit</h1>
  </body>
</html>`;

/*
 * Node.js 내장 http 모듈만 사용하는 최소 정적 서버.
 * npx / npm install 불필요 — WebContainer 부팅 직후 즉시 실행 가능.
 * 매 요청마다 파일을 새로 읽어 캐시 없이 최신 내용을 제공한다.
 */
const SERVER_SCRIPT = `
const http = require('http');
const fs   = require('fs');

http.createServer((req, res) => {
  try {
    const html = fs.readFileSync('./index.html', 'utf-8');
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    });
    res.end(html);
  } catch (e) {
    res.writeHead(500, { 'Cross-Origin-Resource-Policy': 'cross-origin' });
    res.end('Read error: ' + e.message);
  }
}).listen(3000);
`;

/**
 * React JSX 코드를 즉시 실행 가능한 HTML 문서로 래핑한다.
 * React 18 UMD + Babel Standalone을 CDN에서 로드하여 브라우저에서
 * JSX를 컴파일·렌더링한다. WebContainer 서버는 이 HTML을 그대로 제공한다.
 */
function wrapJSX(jsxCode: string): string {
  // Strip `export default` so Babel doesn't emit CommonJS `exports.default`
  const cleanCode = jsxCode.replace(/export\s+default\s+/g, "");

  return `<!doctype html>
<html lang="ko">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <script crossorigin="anonymous" src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script crossorigin="anonymous" src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <script crossorigin="anonymous" src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <style>
      *, *::before, *::after { box-sizing: border-box; }
      html, body {
        margin: 0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background-color: #ffffff;
        color: #0a0a0a;
      }
      @media (prefers-color-scheme: dark) {
        html, body {
          background-color: #0a0a0a;
          color: #fafafa;
        }
      }
    </style>
  </head>
  <body>
    <div id="root" style="width:100%;min-height:100vh;"></div>
    <script>var exports = {}; var module = { exports: {} }; var process = { env: { NODE_ENV: 'development' } };</script>
    <script type="text/babel">
      ${cleanCode}
      const root = ReactDOM.createRoot(document.getElementById('root'));
      root.render(<App />);
    </script>
  </body>
</html>`;
}

/**
 * AI 응답 스트림에서 <boltAction> 태그 안의 순수 코드만 추출한다.
 * 스트리밍 중에도 태그가 완성된 시점부터 파싱 가능하다.
 */
function extractCode(content: string): string | null {
  const match = content.match(/<boltAction[^>]*>([\s\S]*?)<\/boltAction>/);
  return match ? match[1].trim() : null;
}

/**
 * UIMessage.parts 배열에서 텍스트 내용을 추출한다.
 */
function getMessageText(msg: UIMessage): string {
  return msg.parts
    .filter((p): p is TextUIPart => p.type === "text")
    .map((p) => p.text)
    .join("");
}

/**
 * 채팅 메시지 표시용 — XML artifact 블록을 제거하고 사람이 읽을 텍스트만 반환한다.
 * AI가 preamble 없이 XML만 반환할 경우(Gemini 등) 폴백 문자열을 보여준다.
 */
function displayText(raw: string): string {
  const idx = raw.indexOf("<boltArtifact");
  if (idx === -1) return raw;
  const before = raw.slice(0, idx).trim();
  return before || "코드를 렌더링하는 중…";
}

const INITIAL_SNAPSHOTS: Snapshot[] = [
  { id: "v3", label: "헤더 배경 수정",   time: "방금",    active: true  },
  { id: "v2", label: "폰트 사이즈 조정", time: "2분 전",  active: false },
  { id: "v1", label: "초기 템플릿",      time: "10분 전", active: false },
];

/* ── Framer variants ── */
const EASE = [0.16, 1, 0.3, 1] as const;

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.7, ease: EASE } },
};
const stagger = {
  show: { transition: { staggerChildren: 0.08 } },
};

/* ════════════════════════════════════════════════════════
   CanvasClient
════════════════════════════════════════════════════════ */
export default function CanvasClient({
  wc,
  initialCode,
}: {
  wc?: WebContainer | null;
  initialCode?: string | null;
}) {
  /* initialCode는 컴포넌트 마운트 시 이미 확정된 값이므로 ref로 고정 */
  const initialCodeRef = useRef(initialCode ?? INITIAL_HTML);
  /* Supabase에서 받은 JSX면 true, 플레인 HTML fallback이면 false */
  const isJSXRef = useRef(!!initialCode);
  const params   = useSearchParams();
  const router   = useRouter();
  const template = params.get("template") ?? "blank";

  /* ── Editor / Preview state ── */
  const [isEditorOpen,  setIsEditorOpen]  = useState(false);
  const [editorContent, setEditorContent] = useState(() => initialCodeRef.current);
  const [previewUrl,    setPreviewUrl]    = useState<string | null>(null);
  const [previewSrc,    setPreviewSrc]    = useState<string | null>(null);

  /* ── Chat input state (useChat v6에는 input 없음 — 직접 관리) ── */
  const [input, setInput] = useState("");

  /* ── Misc state ── */
  const [selectedModel,   setSelectedModel]   = useState<ModelId>("gemini-2.0-flash");
  const [snapshots,       setSnapshots]       = useState<Snapshot[]>(INITIAL_SNAPSHOTS);
  const [timeMachineOpen, setTimeMachineOpen] = useState(false);

  /* ── Refs ── */
  const bottomRef      = useRef<HTMLDivElement>(null);
  const writeTimer     = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewUrlRef  = useRef<string | null>(null);
  /* 스트리밍 중 마지막으로 WebContainer에 반영한 코드 — 중복 마운트 방지 */
  const lastMountedRef = useRef<string | null>(null);

  /* ── WebContainer 마운트 헬퍼 ── */
  const mountCode = useCallback(async (code: string) => {
    if (!wc || code === lastMountedRef.current) return;
    lastMountedRef.current = code;
    isJSXRef.current = true;
    await wc.mount({ "index.html": { file: { contents: wrapJSX(code) } } });
    const base = previewUrlRef.current;
    if (base) setPreviewSrc(`${base}?t=${Date.now()}`);
  }, [wc]);

  /* ── useChat — Vercel AI SDK v6 ── */
  const { messages, sendMessage, status } = useChat({
    transport: new TextStreamChatTransport({ api: "/api/chat" }),
    messages: [
      {
        id: "init-0",
        role: "assistant",
        parts: [
          {
            type: "text",
            text: "캔버스가 준비됐습니다. 어떤 수정이 필요하신가요?",
            state: "done",
          } satisfies TextUIPart,
        ],
      },
    ],
    onFinish: ({ message }) => {
      /* 스트리밍 완료 시 최종 코드를 에디터 & WebContainer에 확정 반영 */
      const text = getMessageText(message);
      console.log("[Incipit] onFinish — chars:", text.length, "| has artifact:", text.includes("<boltArtifact"));
      const code = extractCode(text);
      if (!code) return;
      setEditorContent(code);
      mountCode(code);
    },
    onError: (error) => {
      console.error("[Incipit] useChat error:", error);
    },
  });

  const isLoading = status === "submitted" || status === "streaming";

  /* ── 스트리밍 중 실시간 에디터 & 프리뷰 동기화 ── */
  useEffect(() => {
    if (!isLoading) return;
    const lastMsg = messages[messages.length - 1];
    if (!lastMsg || lastMsg.role !== "assistant") return;

    const text = getMessageText(lastMsg);
    const code = extractCode(text);
    if (!code) return;

    /* 에디터는 즉시 업데이트 */
    setEditorContent(code);

    /* WebContainer 업데이트는 500ms 디바운스 — 과도한 마운트 방지 */
    if (writeTimer.current) clearTimeout(writeTimer.current);
    writeTimer.current = setTimeout(() => {
      mountCode(code);
    }, 500);
  }, [messages, isLoading, mountCode]);

  /* ── WebContainer 초기화 ── */
  useEffect(() => {
    if (!wc) return;

    let cancelled = false;

    (async () => {
      try {
        /*
         * 재마운트(HMR, 뒤로가기 후 재진입 등) 시 서버가 이미 살아 있다.
         * 이 경우 server-ready 이벤트는 다시 오지 않으므로, 모듈 캐시에서
         * URL을 즉시 복원해 iframe을 바로 보여준다.
         */
        const existingUrl = getServerUrl();

        /* 항상 server.js를 포함해서 마운트 — HMR로 파일시스템이 초기화돼도
         * 서버 프로세스가 server.js를 읽을 수 있도록 보장한다. */
        const mountHtml = isJSXRef.current
          ? wrapJSX(initialCodeRef.current)
          : initialCodeRef.current;
        await wc.mount({
          "index.html": { file: { contents: mountHtml } },
          "server.js":  { file: { contents: SERVER_SCRIPT } },
        });

        if (existingUrl) {
          /* 캐시 히트: 서버가 이미 살아 있으므로 spawn 불필요.
           * 파일만 교체하고 타임스탬프로 iframe을 강제 새로고침한다. */
          previewUrlRef.current = existingUrl;
          setPreviewUrl(existingUrl);
          if (!cancelled) setPreviewSrc(`${existingUrl}?t=${Date.now()}`);
          return;
        }

        if (cancelled) return;

        /* 2. server-ready 이벤트 — spawn 전에 등록해야 놓치지 않음 */
        wc.on("server-ready", (_port: number, url: string) => {
          if (cancelled) return;
          setServerUrl(url);           // 모듈 캐시에 URL 저장
          previewUrlRef.current = url;
          setPreviewUrl(url);
          setPreviewSrc(url);
        });

        /* 3. Node.js 정적 서버 기동 */
        await wc.spawn("node", ["server.js"]);
      } catch (err) {
        console.error("[Incipit] WebContainer initialization failed:", err);
      }
    })();

    return () => { cancelled = true; };
  }, [wc]);

  /* ── 채팅 자동 스크롤 ── */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  /* ── 에디터 변경 → 파일 쓰기 → iframe 갱신 (400ms debounce) ── */
  const handleEditorChange = useCallback((value: string) => {
    setEditorContent(value);
    if (!wc) return;

    if (writeTimer.current) clearTimeout(writeTimer.current);
    writeTimer.current = setTimeout(async () => {
      const writeHtml = isJSXRef.current ? wrapJSX(value) : value;
      /* writeFile 대신 mount() API 규격으로 파일 갱신 — 경로 불일치 방지 */
      await wc.mount({ "index.html": { file: { contents: writeHtml } } });
      lastMountedRef.current = value;
      const base = previewUrlRef.current;
      if (base) setPreviewSrc(`${base}?t=${Date.now()}`);
    }, 400);
  }, [wc]);

  /* ── 채팅 전송 ── */
  const send = () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput("");
    sendMessage(
      { text: trimmed },
      { body: { currentCode: editorContent, model: selectedModel } },
    );
  };

  /* ── 스냅샷 롤백 ── */
  const rollback = (id: string) => {
    setSnapshots((prev) => prev.map((s) => ({ ...s, active: s.id === id })));
    setTimeMachineOpen(false);
  };

  /* ════════════════════════════════════════════
     Render
  ════════════════════════════════════════════ */
  return (
    <div className="h-screen bg-background text-foreground flex flex-col overflow-hidden">

      {/* ── Top Bar ── */}
      <motion.header
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="h-12 shrink-0 flex items-center justify-between px-6 border-b border-line-soft"
      >
        <button
          onClick={() => router.push("/hub")}
          className="text-xs tracking-widest uppercase text-foreground/35 hover:text-foreground transition-colors duration-300"
          style={{ fontFamily: "var(--font-space-grotesk)" }}
        >
          ← Hub
        </button>
        <span className="text-xs tracking-wider uppercase text-foreground/25 font-mono">
          {template}
        </span>
        <button className="text-xs tracking-wider uppercase border border-foreground/20 text-foreground/50 px-3 py-1 hover:border-foreground/60 hover:text-foreground transition-colors duration-300">
          Publish
        </button>
      </motion.header>

      {/* ── 3-Column Body ── */}
      <div className="flex flex-1 overflow-hidden">

        {/* ════════════════════════════
            LEFT — Context-Aware Chat
        ════════════════════════════ */}
        <motion.aside
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
          className="w-72 shrink-0 flex flex-col border-r border-line-soft overflow-hidden"
        >
          <div className="px-5 pt-5 pb-4 shrink-0 flex items-center justify-between">
            <p className="text-2xs tracking-ultra uppercase text-foreground/30">
              AI Context
            </p>
            {/* Model selector — plain text toggle, no borders */}
            <div className="flex items-center gap-2">
              {MODELS.map((m, i) => (
                <span key={m.id} className="flex items-center gap-2">
                  {i > 0 && <span className="text-foreground/15 text-2xs select-none">·</span>}
                  <button
                    onClick={() => setSelectedModel(m.id)}
                    className={[
                      "text-2xs tracking-ultra uppercase transition-colors duration-200",
                      selectedModel === m.id
                        ? "text-foreground/65"
                        : "text-foreground/20 hover:text-foreground/45",
                    ].join(" ")}
                  >
                    {m.label}
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-5 pb-4 flex flex-col gap-5">
            <motion.div variants={stagger} initial="hidden" animate="show" className="flex flex-col gap-5">
              {messages.map((msg, i) => {
                const raw  = getMessageText(msg);
                const text = msg.role === "assistant" ? displayText(raw) : raw;
                if (!text) return null;
                return (
                  <motion.div key={msg.id ?? i} variants={fadeUp} className="flex flex-col gap-1">
                    <span className="text-2xs tracking-wider uppercase text-foreground/25">
                      {msg.role === "assistant" ? "Incipit" : "You"}
                    </span>
                    <p className={[
                      "text-xs leading-relaxed tracking-wide",
                      msg.role === "assistant" ? "text-foreground/60" : "text-foreground/80",
                    ].join(" ")}>
                      {text}
                    </p>
                  </motion.div>
                );
              })}
              {/* 스트리밍 로딩 인디케이터 */}
              {isLoading && (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex flex-col gap-1"
                >
                  <span className="text-2xs tracking-wider uppercase text-foreground/25">
                    Incipit
                  </span>
                  <motion.p
                    animate={{ opacity: [0.3, 0.7, 0.3] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                    className="text-xs text-foreground/40 tracking-wide"
                  >
                    생성 중…
                  </motion.p>
                </motion.div>
              )}
            </motion.div>
            <div ref={bottomRef} />
          </div>

          <div className="shrink-0 border-t border-line-soft px-5 py-4">
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && send()}
                placeholder="수정 사항을 입력하세요…"
                disabled={isLoading}
                className="flex-1 bg-transparent text-xs text-foreground placeholder:text-foreground/25 outline-none tracking-wide caret-foreground/60 disabled:opacity-40"
              />
              <button
                onClick={send}
                disabled={isLoading}
                className="shrink-0 text-2xs tracking-ultra uppercase text-foreground/30 hover:text-foreground/70 transition-colors duration-200 disabled:opacity-30"
              >
                →
              </button>
            </div>
          </div>
        </motion.aside>

        {/* ════════════════════════════
            CENTER — Monaco Editor (collapsible)
        ════════════════════════════ */}
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: isEditorOpen ? 480 : 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="shrink-0 overflow-hidden flex flex-col"
        >
          {/* 내부 고정폭 컨테이너 — 애니메이션 중 내용이 찌그러지지 않도록 */}
          <div className="w-[480px] h-full flex flex-col border-r border-line-soft">
            <div className="px-5 h-9 shrink-0 flex items-center justify-between border-b border-line-soft">
              <p className="text-2xs tracking-ultra uppercase text-foreground/30">
                Editor
              </p>
              <button
                onClick={() => setIsEditorOpen(false)}
                className="text-sm leading-none text-foreground/25 hover:text-foreground/60 transition-colors duration-200 px-1"
                aria-label="에디터 닫기"
              >
                ‹
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <Editor
                value={editorContent}
                language="javascript"
                onChange={handleEditorChange}
              />
            </div>
          </div>
        </motion.div>

        {/* ════════════════════════════
            RIGHT — iframe Preview
        ════════════════════════════ */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.25, ease: EASE }}
          className="flex-1 relative flex flex-col overflow-hidden"
        >
          {/* Preview header */}
          <div className="px-5 h-9 shrink-0 flex items-center justify-between border-b border-line-soft">
            <div className="flex items-center gap-3">
              {/* 에디터가 닫혔을 때만 열기 버튼 표시 */}
              <AnimatePresence>
                {!isEditorOpen && (
                  <motion.button
                    key="editor-open"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => setIsEditorOpen(true)}
                    className="text-sm leading-none text-foreground/25 hover:text-foreground/60 transition-colors duration-200"
                    aria-label="에디터 열기"
                  >
                    ›
                  </motion.button>
                )}
              </AnimatePresence>
              <p className="text-2xs tracking-ultra uppercase text-foreground/30">
                Preview
              </p>
            </div>
            {previewUrl && (
              <span className="text-2xs font-mono text-foreground/20 tracking-wide">
                localhost:3000
              </span>
            )}
          </div>

          {/* iframe / connecting state */}
          <div className="flex-1 relative overflow-hidden">
            {previewSrc ? (
              <iframe
                src={previewSrc}
                title="Incipit Preview"
                className="w-full h-full border-0 bg-white"
                sandbox="allow-scripts allow-same-origin"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <motion.p
                  animate={{ opacity: [0.15, 0.5, 0.15] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                  className="text-2xs tracking-ultra uppercase text-foreground/30"
                  style={{ fontFamily: "var(--font-space-grotesk)" }}
                >
                  Connecting...
                </motion.p>
              </div>
            )}

            {/* ── Floating Toolbar ── */}
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.45, ease: EASE }}
              className="absolute top-4 right-4 flex flex-col items-end gap-3 z-10"
            >
              <div className="relative flex flex-col items-end gap-2">
                <button
                  onClick={() => setTimeMachineOpen((v) => !v)}
                  className="text-2xs tracking-ultra uppercase text-foreground/30 hover:text-foreground/70 transition-colors duration-200"
                >
                  Time Machine
                </button>

                <AnimatePresence>
                  {timeMachineOpen && (
                    <motion.div
                      key="snapshots"
                      initial={{ opacity: 0, y: -4, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0,  scale: 1 }}
                      exit={{    opacity: 0, y: -4, scale: 0.98 }}
                      transition={{ duration: 0.25, ease: EASE }}
                      className="flex flex-col border border-line-soft bg-background overflow-hidden"
                    >
                      {snapshots.map((snap, i) => (
                        <button
                          key={snap.id}
                          onClick={() => rollback(snap.id)}
                          className={[
                            "flex items-center justify-between gap-8 px-4 py-2.5 text-left",
                            "hover:bg-foreground/[0.04] transition-colors duration-150",
                            i !== 0 ? "border-t border-line-soft" : "",
                          ].join(" ")}
                        >
                          <span className={[
                            "text-2xs tracking-wide whitespace-nowrap",
                            snap.active ? "text-foreground/80" : "text-foreground/40",
                          ].join(" ")}>
                            {snap.label}
                          </span>
                          <span className="text-2xs text-foreground/25 font-mono whitespace-nowrap">
                            {snap.time}
                          </span>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <span className="w-full h-px bg-foreground/10" />

              <button className="text-2xs tracking-ultra uppercase text-foreground/30 border border-foreground/15 px-3 py-1.5 hover:border-foreground/50 hover:text-foreground/70 transition-colors duration-200">
                Deploy
              </button>
            </motion.div>

            {/* Active snapshot indicator */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.5 }}
              className="absolute bottom-4 right-4 flex items-center gap-2 z-10"
            >
              <span className="w-1 h-1 rounded-full bg-foreground/30" />
              <span className="text-2xs font-mono text-foreground/25 tracking-wide">
                {snapshots.find((s) => s.active)?.label ?? "—"}
              </span>
            </motion.div>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
