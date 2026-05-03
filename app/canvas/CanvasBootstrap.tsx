"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useSearchParams } from "next/navigation";
import { getWebContainer } from "@/lib/webcontainer";
import { supabase } from "@/lib/supabase";
import type { WebContainer } from "@webcontainer/api";
import CanvasClient from "./CanvasClient";

type BootState = "booting" | "ready" | "error";

export default function CanvasBootstrap() {
  const [state,       setState]       = useState<BootState>("booting");
  const [wc,          setWc]          = useState<WebContainer | null>(null);
  const [initialCode, setInitialCode] = useState<string | null>(null);
  const [error,       setError]       = useState<string | null>(null);

  const params     = useSearchParams();
  const templateId = params.get("template");

  useEffect(() => {
    /* WebContainer boot + template fetch를 병렬로 실행 */
    const fetchCode = templateId
      ? supabase
          .from("templates")
          .select("initial_code")
          .eq("id", templateId)
          .single()
          .then(({ data }) => (data?.initial_code as string | null) ?? null)
      : Promise.resolve(null);

    Promise.all([getWebContainer(), fetchCode])
      .then(([instance, code]) => {
        setWc(instance);
        setInitialCode(code);
        setState("ready");
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : String(err));
        setState("error");
      });
  }, [templateId]);

  /* ── Booting ── */
  if (state === "booting") {
    return (
      <div className="h-screen bg-background flex items-center justify-center">
        <motion.p
          animate={{ opacity: [0.2, 0.6, 0.2] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
          className="text-xs tracking-[0.2em] uppercase text-foreground font-light"
          style={{ fontFamily: "var(--font-space-grotesk)" }}
        >
          Starting Engine...
        </motion.p>
      </div>
    );
  }

  /* ── Error ── */
  if (state === "error") {
    return (
      <div className="h-screen bg-background flex flex-col items-center justify-center gap-4">
        <p
          className="text-xs tracking-[0.2em] uppercase text-foreground/40"
          style={{ fontFamily: "var(--font-space-grotesk)" }}
        >
          Engine Error
        </p>
        <span className="w-8 h-px bg-foreground/10" />
        <p className="text-xs text-foreground/30 tracking-wide font-mono max-w-sm text-center leading-loose">
          {error}
        </p>
      </div>
    );
  }

  /* ── Ready ── */
  return <CanvasClient wc={wc} initialCode={initialCode} />;
}
