"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const CATEGORIES = [
  { id: "all",    label: "전체" },
  { id: "SaaS",  label: "SaaS 랜딩페이지" },
  { id: "어드민", label: "사내 어드민 대시보드" },
  { id: "AI 챗봇", label: "AI 챗봇 인터페이스" },
  { id: "포트폴리오", label: "포트폴리오" },
  { id: "블로그",  label: "블로그 & 매거진" },
];

/* Supabase `templates` 테이블 실제 스키마 */
type Template = {
  id: string;
  title: string;
  category: string;
  description: string;
};

export default function HubPage() {
  const [active,     setActive]     = useState("all");
  const [templates,  setTemplates]  = useState<Template[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [hoveredId,  setHoveredId]  = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    supabase
      .from("templates")
      .select("id, title, category, description")
      .order("title")
      .then(({ data, error }) => {
        if (!error && data) setTemplates(data as Template[]);
        setLoading(false);
      });
  }, []);

  const filtered =
    active === "all"
      ? templates
      : templates.filter((t) => t.category === active);

  return (
    <div className="min-h-screen bg-background text-foreground">

      {/* ── Header ── */}
      <header className="px-12 pt-12 pb-0 flex items-center justify-between">
        <button
          onClick={() => router.push("/")}
          className="text-sm font-medium tracking-widest uppercase text-foreground/40 hover:text-foreground transition-colors duration-300"
          style={{ fontFamily: "var(--font-space-grotesk)" }}
        >
          Incipit
        </button>
        <span className="text-xs tracking-wider uppercase text-foreground/25">
          Template Hub
        </span>
      </header>

      {/* ── Page Title ── */}
      <div className="px-12 pt-16 pb-10">
        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="text-4xl font-medium tracking-tighter text-foreground"
          style={{ fontFamily: "var(--font-space-grotesk)" }}
        >
          템플릿을 선택하세요.
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="mt-3 text-sm font-light text-foreground/40 tracking-wide leading-relaxed"
        >
          모든 템플릿은 Next.js + Tailwind CSS 기반으로 즉시 배포 가능합니다.
        </motion.p>
      </div>

      {/* ── Category Tabs ── */}
      <div className="px-12 border-b border-line-soft">
        <nav className="flex items-end gap-8">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setActive(cat.id)}
              className="relative pb-3 text-xs tracking-wide transition-colors duration-200"
              style={{
                color:
                  active === cat.id
                    ? "var(--color-foreground)"
                    : "color-mix(in srgb, var(--color-foreground) 35%, transparent)",
              }}
            >
              {cat.label}
              {active === cat.id && (
                <motion.span
                  layoutId="tab-indicator"
                  className="absolute bottom-0 left-0 right-0 h-px bg-foreground"
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                />
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* ── Gallery Grid ── */}
      <main className="px-12 py-12">
        <motion.div
          layout
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-line-soft border border-line-soft"
        >
          <AnimatePresence mode="popLayout">
            {filtered.map((tpl) => (
              <TemplateCard
                key={tpl.id}
                template={tpl}
                onClick={() =>
                  router.push(`/canvas?template=${tpl.id}`)
                }
                isHovered={hoveredId === tpl.id}
                isAnyHovered={hoveredId !== null}
                onMouseEnter={() => setHoveredId(tpl.id)}
                onMouseLeave={() => setHoveredId(null)}
              />
            ))}
          </AnimatePresence>
          {Array.from({
            length: filtered.length === 0 ? 0 : (3 - (filtered.length % 3)) % 3,
          }).map((_, i) => (
            <div key={`filler-${i}`} className="bg-background" />
          ))}
        </motion.div>

        {(loading || filtered.length === 0) && (
          <div className="flex items-center justify-center py-32">
            <p className="text-xs tracking-wider uppercase text-foreground/20">
              {loading ? "불러오는 중..." : "준비 중입니다."}
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

/* ── Template Card ── */
function TemplateCard({
  template,
  onClick,
  isHovered,
  isAnyHovered,
  onMouseEnter,
  onMouseLeave,
}: {
  template: Template;
  onClick: () => void;
  isHovered: boolean;
  isAnyHovered: boolean;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}) {
  const scale = isHovered ? 1.02 : isAnyHovered ? 0.96 : 1;
  const opacity = isHovered ? 1 : isAnyHovered ? 0.4 : 1;
  const zIndex = isHovered ? 10 : 0;

  return (
    <motion.article
      layout
      initial={{ opacity: 0 }}
      animate={{ scale, opacity, zIndex }}
      exit={{ opacity: 0 }}
      transition={{ type: "spring", bounce: 0, duration: 0.4 }}
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="group relative bg-background px-8 py-10 cursor-pointer flex flex-col gap-6"
    >
      {/* Preview placeholder */}
      <div className="w-full aspect-[16/9] border border-line-soft flex items-center justify-center overflow-hidden">
        <span
          className="text-3xl font-medium tracking-tighter text-foreground/10 select-none"
          style={{ fontFamily: "var(--font-space-grotesk)" }}
        >
          {template.title}
        </span>
      </div>

      {/* Info */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-2xs tracking-ultra uppercase text-foreground/30">
            {template.category}
          </span>
        </div>

        <h3
          className="text-base font-medium tracking-tight text-foreground"
          style={{ fontFamily: "var(--font-space-grotesk)" }}
        >
          {template.title}
        </h3>
        <p className="text-xs font-light text-foreground/45 leading-relaxed tracking-wide">
          {template.description}
        </p>
      </div>

      {/* Hover CTA */}
      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 -translate-y-1 group-hover:translate-y-0 transition-transform">
        <span className="text-2xs tracking-ultra uppercase text-foreground/60">
          이 템플릿으로 시작
        </span>
        <span className="text-foreground/40">→</span>
      </div>
    </motion.article>
  );
}
