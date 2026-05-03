"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useMotionValueEvent,
} from "framer-motion";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Cubic ease-in-out, clamped to [0,1]. Applied on top of the spring value for
 *  each phase so each ceiling-bump decelerates naturally. */
function smoothstep(t: number): number {
  const c = Math.min(Math.max(t, 0), 1);
  return c * c * (3 - 2 * c);
}

// ─── Layout constants ─────────────────────────────────────────────────────────

const CEILING_TOP       = 32;   // px from viewport top — where elements "land"
const CEILING_LEFT      = 48;   // px from viewport left — logo's final left edge
const DOCK_GAP          = 32;   // px gap between logo's right edge and slogan's left edge
const SLOGAN_PAUSE_PX   = 80;   // scroll px for Act 2 pause + merge (fast)
const SLOGAN_DOCK_PX    = 150;  // scroll px for Act 4 leftward dock slide

// ─── LandingScene ─────────────────────────────────────────────────────────────

export default function LandingScene() {

  // ── Hero scroll ──────────────────────────────────────────────────────────
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: heroProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end end"],
  });
  // Spring gives buttery, tactile physics to all scroll-linked transforms.
  const smoothHero = useSpring(heroProgress, {
    stiffness: 80,
    damping: 22,
    restDelta: 0.001,
  });

  // Raw pixel scroll position — used for the logo's 1:1 natural drag.
  const { scrollY } = useScroll();

  // ── Element measurement ───────────────────────────────────────────────────
  // We measure the actual rendered positions so the ceiling distances are exact
  // regardless of viewport size or font rendering. All values start at 0 (SSR
  // safe — smoothHero is also 0 before any scrolling, so transforms return 0).

  const logoRef  = useRef<HTMLHeadingElement>(null);
  const part1Ref = useRef<HTMLSpanElement>(null);
  const part2Ref = useRef<HTMLSpanElement>(null);

  const mRef = useRef({
    logoCeilingY:      0,  // px logo must rise to reach CEILING_TOP
    logoLeftX:         0,  // px logo must slide left to reach CEILING_LEFT
    logoSlideDistance: 0,  // px of scrolling over which logo X slides (≈ 35vh)
    sloganCeilingY:    0,  // px part1 must rise to CEILING_TOP (more than logo — it starts lower)
    sloganDockX:       0,  // px slogan group must slide to dock beside logo (accounts for merge offset)
    part1MergeX:       0,  // px part1 shifts LEFT symmetrically (negative value)
    part2MergeY:       0,  // px part2 rises UP to join part1's baseline (negative value)
    part2MergeX:       0,  // px part2 shifts RIGHT symmetrically (positive value)
  });

  useEffect(() => {
    function measure() {
      const logo = logoRef.current;
      const p1   = part1Ref.current;
      const p2   = part2Ref.current;
      if (!logo || !p1 || !p2) return;

      const lr  = logo.getBoundingClientRect();
      const p1r = p1.getBoundingClientRect();
      const p2r = p2.getBoundingClientRect();

      // Symmetric merge constants: both lines spread outward from their shared center.
      // Part1 shifts LEFT by half of (part2.width + gap);
      // Part2 shifts RIGHT by half of (part1.width + gap) and rises to part1's baseline.
      const MERGE_GAP  = 6;
      const p1MergeX   = -(p2r.width + MERGE_GAP) / 2;
      const p2MergeX   =  (p1r.width + MERGE_GAP) / 2;
      const p2MergeY   = -(p2r.top - p1r.top);

      // sloganDockX: how far the GROUP must translate so that Part1's final absolute left
      // (after it has already moved left by p1MergeX) lands at the target dock position.
      const targetLeft = CEILING_LEFT + lr.width + DOCK_GAP;
      const sloganDockX = (p1r.left + p1MergeX) - targetLeft;

      mRef.current = {
        logoCeilingY:      lr.top  - CEILING_TOP,
        logoLeftX:         lr.left - CEILING_LEFT,
        logoSlideDistance: window.innerHeight * 0.35,
        sloganCeilingY:    p1r.top - CEILING_TOP,
        sloganDockX,
        part1MergeX:       p1MergeX,
        part2MergeY:       p2MergeY,
        part2MergeX:       p2MergeX,
      };
    }
    measure();
    document.fonts.ready.then(measure);
  }, []);

  // ── Per-element transforms ────────────────────────────────────────────────
  //
  // Logo — driven by raw scrollY (pixels), giving true 1:1 document-flow feel:
  //   scrollY 0 → logoCeilingY px   : logo rises 1px per 1px scrolled (natural drag)
  //   scrollY logoCeilingY → +logoSlideDistance : logo glides left over ~35vh of scrolling
  //
  // Slogan — still driven by smoothHero (spring) per the user's earlier approval:
  //   0.10 → 0.25  Part2 merge — happens WHILE slogan ascends, well before ceiling
  //   0.10 → 0.40  Slogan Y rises to ceiling
  //   0.40 → 0.50  Slogan X docks beside logo

  // 1:1 vertical drag — translateY matches scrollY exactly until ceiling, then clamps.
  const logoY = useTransform(scrollY, (sy) =>
    -Math.min(Math.max(sy, 0), mRef.current.logoCeilingY));

  // Horizontal glide — starts only after logo is pinned at ceiling, eases over ~35vh.
  const logoX = useTransform(scrollY, (sy) => {
    const after = sy - mRef.current.logoCeilingY;
    return -mRef.current.logoLeftX * smoothstep(after / mRef.current.logoSlideDistance);
  });

  // ── Slogan: 3-Act "Traffic Light" choreography ───────────────────────────
  //
  // Scroll checkpoints (all in raw px):
  //   A = logoCeilingY                          logo hits ceiling → slogan pauses here
  //   B = A + logoSlideDistance                 pause ends → logo has fully slid left
  //   C = B + (sloganCeilingY − A)              slogan hits its own ceiling
  //     = logoSlideDistance + sloganCeilingY
  //
  // Act 1  [0, A]    : sloganY moves 1:1 (same physics as logo)
  // Act 2  [A, B]    : sloganY FROZEN at −A; symmetric merge plays out in full
  // Act 3  [B, C]    : sloganY resumes 1:1 until ceiling; sloganX docks after C

  // Scroll checkpoints for the 3-Act choreography:
  //   A = logoCeilingY                              logo hits ceiling, slogan pauses
  //   B = A + SLOGAN_PAUSE_PX                       pause ends (150 px — snappy)
  //   C = B + (sloganCeilingY − A)                  slogan hits its own ceiling
  //     = SLOGAN_PAUSE_PX + sloganCeilingY

  const sloganY = useTransform(scrollY, (sy) => {
    const A    = mRef.current.logoCeilingY;
    const B    = A + SLOGAN_PAUSE_PX;
    const ceil = mRef.current.sloganCeilingY;
    if (sy <= A) return -Math.max(sy, 0);       // Act 1: 1:1 ascent
    if (sy <= B) return -A;                     // Act 2: frozen while merge plays
    return -Math.min(A + (sy - B), ceil);       // Act 3: resume 1:1 → clamp at ceiling
  });

  // Act 4: dock left, starts only after sloganY is clamped at ceiling (scrollY > C).
  const sloganX = useTransform(scrollY, (sy) => {
    const C = SLOGAN_PAUSE_PX + mRef.current.sloganCeilingY;
    return -mRef.current.sloganDockX * smoothstep((sy - C) / SLOGAN_DOCK_PX);
  });

  // Merge fraction: spans exactly the Pause Zone [A, B=A+150] → t: [0, 1].
  const mergeFraction = (sy: number) => {
    const A = mRef.current.logoCeilingY;
    return smoothstep((sy - A) / SLOGAN_PAUSE_PX);
  };

  const part1X = useTransform(scrollY, (sy) =>
    mRef.current.part1MergeX * mergeFraction(sy));

  const part2Y = useTransform(scrollY, (sy) =>
    mRef.current.part2MergeY * mergeFraction(sy));

  const part2X = useTransform(scrollY, (sy) =>
    mRef.current.part2MergeX * mergeFraction(sy));

  // Divider fades out once the ascent starts.
  // Hero scroll is now only 10vh (h-[110vh] container), so fractions compress accordingly.
  const dividerOpacity = useTransform(smoothHero, [0.10, 0.80], [0.2, 0]);

  const hintOpacity = useTransform(smoothHero, [0, 0.50], [1, 0]);

  // ── Storytelling scroll ──────────────────────────────────────────────────
  const storyRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: storyProgress } = useScroll({
    target: storyRef,
    offset: ["start start", "end end"],
  });

  const STEPS = [
    { num: "01", line1: "수백가지의",           line2: "생각들이 모인 곳."  },
    { num: "02", line1: "코딩 없이 텍스트만으로", line2: "완성하는 UI."      },
    { num: "03", line1: "실시간으로 확인하는",   line2: "압도적 결과물."     },
  ];

  const [currentStep, setCurrentStep] = useState(0);

  useMotionValueEvent(storyProgress, "change", (latest) => {
    if (latest < 0.33)      setCurrentStep(0);
    else if (latest < 0.66) setCurrentStep(1);
    else                    setCurrentStep(2);
  });

  return (
    <div className="bg-background w-full">

      {/* ══════════════════════════════════════════════════════════════════════
          FIXED HEADER LAYER — Logo + Divider + Slogan
          Lives outside the hero scroll context so it persists as a seamless,
          borderless global header once docked. pointer-events-none on the
          wrapper; pointer-events-auto on the interactive children.
      ══════════════════════════════════════════════════════════════════════ */}
      <div className="fixed inset-0 z-50 pointer-events-none flex flex-col items-center justify-center">

        {/* Entry fade-in — runs once on mount, identical to before */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Static flex column — children translate independently via scrollY */}
          <div className="flex flex-col items-center gap-9">

            {/* ── Logo ────────────────────────────────────────────────────── */}
            <motion.div style={{ y: logoY, x: logoX }} className="pointer-events-auto">
              <Link href="/hub" className="cursor-pointer">
                <h1
                  ref={logoRef}
                  style={{ fontFamily: "var(--font-space-grotesk)" }}
                  className="text-[clamp(3rem,8vw,7rem)] font-medium tracking-[-0.05em] text-foreground leading-none select-none"
                >
                  Incipit
                </h1>
              </Link>
            </motion.div>

            {/* ── Divider ─────────────────────────────────────────────────── */}
            <motion.span
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.9, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
              style={{ opacity: dividerOpacity }}
              className="block w-10 h-px bg-foreground origin-center"
            />

            {/* ── Slogan ──────────────────────────────────────────────────── */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1.1, delay: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto"
            >
              <motion.div
                style={{ y: sloganY, x: sloganX, fontFamily: "var(--font-inter)" }}
                className="flex flex-col items-center"
              >
                <motion.span
                  ref={part1Ref}
                  style={{ x: part1X }}
                  className="text-sm font-light tracking-wide text-foreground/50 leading-loose select-none whitespace-nowrap"
                >
                  가장 정제되고 우아한 시작,
                </motion.span>
                <motion.span
                  ref={part2Ref}
                  style={{ y: part2Y, x: part2X }}
                  className="text-sm font-light tracking-wide text-foreground/50 leading-loose select-none whitespace-nowrap"
                >
                  코딩은 이미 완성되어 있습니다.
                </motion.span>
              </motion.div>
            </motion.div>

          </div>
        </motion.div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          HERO SECTION — scroll driver + hint only
      ══════════════════════════════════════════════════════════════════════ */}
      <div ref={heroRef} className="h-[110vh] bg-background">
        <div className="sticky top-0 h-screen w-full relative flex flex-col items-center justify-center">

          {/* Scroll hint */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 2 }}
            className="absolute bottom-10 left-1/2 -translate-x-1/2 pointer-events-none"
          >
            <motion.div style={{ opacity: hintOpacity }} className="flex flex-col items-center gap-2">
              <motion.span
                animate={{ y: [0, 5, 0] }}
                transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
                className="text-[10px] tracking-[0.18em] uppercase text-foreground/20 select-none"
              >
                scroll
              </motion.span>
            </motion.div>
          </motion.div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          STORYTELLING SECTION
      ══════════════════════════════════════════════════════════════════════ */}
      {/* relative + z-10 ensures this stays beneath the fixed header layer (z-50) */}
      <div ref={storyRef} className="relative z-10 h-[300vh] bg-background">
        <div className="sticky top-0 h-screen w-full flex items-center justify-between px-16">

          <div className="w-[40%]">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              >
                <span
                  className="block text-[10px] tracking-[0.22em] uppercase text-foreground/25 mb-6 select-none"
                  style={{ fontFamily: "var(--font-inter)" }}
                >
                  {STEPS[currentStep].num}
                </span>
                <h2
                  className="text-3xl font-medium tracking-tight text-foreground leading-snug"
                  style={{ fontFamily: "var(--font-space-grotesk)" }}
                >
                  {STEPS[currentStep].line1}
                  <br />
                  {STEPS[currentStep].line2}
                </h2>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="w-[55%]">
            <div
              className="w-full aspect-video rounded-xl flex items-center justify-center
                         text-[10px] tracking-[0.2em] uppercase text-foreground/30
                         border border-foreground/8"
              style={{ fontFamily: "var(--font-inter)" }}
            >
              VIDEO PLACEHOLDER
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
