"use client";

import { useState, useEffect } from "react";
import MonacoEditor, { type OnMount, type BeforeMount } from "@monaco-editor/react";

/* ── Incipit Minimal Theme ─────────────────────────────────────────────────
   흑백 모노톤 기반. 색상 노이즈를 제거하고 타이포그래피만으로 코드를 읽는 경험.
   키워드는 medium weight, 리터럴은 faint, 주석은 최소 존재감.
────────────────────────────────────────────────────────────────────────── */
const defineTheme: BeforeMount = (monaco) => {
  monaco.editor.defineTheme("incipit-light", {
    base: "vs",
    inherit: false,
    rules: [
      { token: "",             foreground: "1a1a1a" },
      { token: "comment",      foreground: "b0b0b0", fontStyle: "italic" },
      { token: "keyword",      foreground: "0a0a0a", fontStyle: "bold" },
      { token: "string",       foreground: "525252" },
      { token: "number",       foreground: "525252" },
      { token: "type",         foreground: "1a1a1a", fontStyle: "bold" },
      { token: "variable",     foreground: "1a1a1a" },
      { token: "function",     foreground: "1a1a1a" },
      { token: "operator",     foreground: "737373" },
      { token: "delimiter",    foreground: "a3a3a3" },
      { token: "tag",          foreground: "1a1a1a" },
      { token: "attribute.name",  foreground: "525252" },
      { token: "attribute.value", foreground: "737373" },
    ],
    colors: {
      // 배경 / 텍스트
      "editor.background":              "#fafafa",
      "editor.foreground":              "#1a1a1a",

      // 커서 · 선택
      "editorCursor.foreground":        "#0a0a0a",
      "editor.selectionBackground":     "#0a0a0a18",
      "editor.inactiveSelectionBackground": "#0a0a0a0c",
      "editor.selectionHighlightBackground": "#0a0a0a0a",

      // 현재 줄 — 아주 미묘한 강조
      "editor.lineHighlightBackground":  "#00000006",
      "editor.lineHighlightBorder":      "#00000000",

      // 줄번호
      "editorLineNumber.foreground":     "#d4d4d4",
      "editorLineNumber.activeForeground": "#a3a3a3",

      // 괄호 쌍
      "editorBracketMatch.background":   "#0a0a0a0c",
      "editorBracketMatch.border":       "#a3a3a3",

      // 인덴트 가이드
      "editorIndentGuide.background1":   "#e5e5e5",
      "editorIndentGuide.activeBackground1": "#d4d4d4",

      // 스크롤바 — 존재감 최소화
      "scrollbarSlider.background":      "#0a0a0a0c",
      "scrollbarSlider.hoverBackground": "#0a0a0a18",
      "scrollbarSlider.activeBackground":"#0a0a0a26",

      // 위젯 배경 (자동완성 등)
      "editorWidget.background":         "#fafafa",
      "editorWidget.border":             "#e5e5e5",
      "editorSuggestWidget.background":  "#fafafa",
      "editorSuggestWidget.border":      "#e5e5e5",
      "editorSuggestWidget.selectedBackground": "#0a0a0a08",

      // 기타 노이즈 제거
      "editor.wordHighlightBackground":  "#00000000",
      "editor.wordHighlightStrongBackground": "#00000000",
      "editorOverviewRuler.border":      "#00000000",
    },
  });
};

const onMount: OnMount = (editor) => {
  editor.layout();
  // 마운트 후 Monaco 내장 포매터로 코드 정렬 (JS/TS 언어 서비스 기반)
  setTimeout(() => {
    editor.getAction("editor.action.formatDocument")?.run();
  }, 300);
};

/* ── Props ── */
interface EditorProps {
  value?: string;
  language?: string;
  onChange?: (value: string) => void;
  readOnly?: boolean;
}

export default function Editor({
  value = "",
  language = "typescript",
  onChange,
  readOnly = false,
}: EditorProps) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setIsDark(mq.matches);
    const handler = (e: MediaQueryListEvent) => setIsDark(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  return (
    <MonacoEditor
      height="100%"
      language={language}
      value={value}
      theme={isDark ? "vs-dark" : "incipit-light"}
      beforeMount={defineTheme}
      onMount={onMount}
      onChange={(v) => onChange?.(v ?? "")}
      options={{
        // 레이아웃
        fontSize: 13,
        lineHeight: 22,
        fontFamily: '"Geist Mono", "JetBrains Mono", "Fira Code", monospace',
        fontLigatures: true,
        letterSpacing: 0.3,
        padding: { top: 24, bottom: 24 },

        // 미니맵 OFF
        minimap: { enabled: false },

        // 스크롤바 — 오버레이 방식으로 최소화
        scrollbar: {
          vertical:             "hidden",
          horizontal:           "hidden",
          verticalScrollbarSize: 0,
          horizontalScrollbarSize: 0,
        },
        overviewRulerLanes: 0,
        overviewRulerBorder: false,
        hideCursorInOverviewRuler: true,

        // 줄 번호
        lineNumbers: "on",
        lineDecorationsWidth: 8,
        lineNumbersMinChars: 3,

        // 불필요한 UI 제거
        glyphMargin: false,
        folding: false,
        foldingHighlight: false,
        renderLineHighlightOnlyWhenFocus: true,
        renderWhitespace: "none",
        guides: { bracketPairs: false, indentation: true },

        // 편집
        readOnly,
        wordWrap: "on",
        tabSize: 2,
        insertSpaces: true,
        autoClosingBrackets: "always",
        autoClosingQuotes: "always",
        formatOnPaste: true,
        smoothScrolling: true,
        cursorBlinking: "smooth",
        cursorSmoothCaretAnimation: "on",
      }}
    />
  );
}
