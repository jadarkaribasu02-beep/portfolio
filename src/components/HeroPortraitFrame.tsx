"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface HeroPortraitFrameProps {
  ownerName: string;
  location?: string;
  avatarUrl: string | null;
}

const SPARKLES = [
  { className: "-top-4 right-12 h-2 w-2 rounded-full bg-[#fffbe0] shadow-[0_0_14px_4px_rgba(255,196,0,0.92)] animate-golden-spark-a" },
  { className: "top-6 -right-6 h-2.5 w-2.5 rounded-full bg-[#ffe047] shadow-[0_0_16px_5px_rgba(255,180,0,0.88)] animate-golden-spark-b" },
  { className: "top-1/4 -left-7 h-2 w-2 rounded-full bg-[#fff7c2] shadow-[0_0_13px_4px_rgba(245,184,0,0.86)] animate-golden-spark-c" },
  { className: "bottom-16 -right-7 h-2 w-2 rounded-full bg-[#ffd43b] shadow-[0_0_14px_4px_rgba(245,166,0,0.88)] animate-golden-spark-a" },
  { className: "bottom-6 -left-6 h-2.5 w-2.5 rounded-full bg-[#fffbe0] shadow-[0_0_16px_5px_rgba(255,196,0,0.9)] animate-golden-spark-b" },
  { className: "-bottom-4 left-16 h-2 w-2 rounded-full bg-[#ffe066] shadow-[0_0_13px_4px_rgba(255,184,0,0.88)] animate-golden-spark-c" },
  { className: "-top-3 left-14 h-2 w-2 rounded-[2px] bg-[#fffef0] shadow-[0_0_12px_3px_rgba(245,196,36,0.95)] animate-golden-glint" },
  { className: "bottom-24 -left-4 h-1.5 w-1.5 rounded-[2px] bg-[#fff8c4] shadow-[0_0_10px_3px_rgba(245,186,20,0.88)] animate-golden-glint" },
  { className: "top-1/2 -right-5 h-1.5 w-1.5 rounded-full bg-[#fff9d4] shadow-[0_0_12px_3px_rgba(255,204,48,0.92)] animate-golden-spark-c" },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "KJ";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function HeroPortraitFrame({
  ownerName,
  avatarUrl,
}: HeroPortraitFrameProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setImageFailed(false);
  }, [avatarUrl]);

  const resolvedSrc = avatarUrl || "/images/owner-portrait.jpg";

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92, y: 16 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex flex-col items-center justify-center select-none"
    >
      <div className="group relative w-[272px] sm:w-[338px] lg:w-[390px] aspect-square">
        {/* 1. Prominent warm golden ambient glow (balanced for both light & dark modes) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-12 z-0 rounded-[3.4rem] blur-3xl animate-golden-aura"
          style={{ background: "var(--ed-portrait-halo)" }}
        />

        {/* 2. Subtle tilted golden energy trail arc orbiting outside */}
        <svg
          aria-hidden="true"
          viewBox="-140 -100 680 600"
          className="pointer-events-none absolute -inset-[22%] z-[1] h-[144%] w-[144%] overflow-visible"
        >
          <defs>
            <filter
              id="dualHeroOrbitGlow"
              x="-35%"
              y="-35%"
              width="170%"
              height="170%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur stdDeviation="4.5" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <g transform="rotate(-18 200 200)">
            <ellipse
              cx="200"
              cy="200"
              rx="276"
              ry="132"
              fill="none"
              stroke="rgba(235,176,12,0.28)"
              strokeWidth="1.2"
            />
            <ellipse
              cx="200"
              cy="200"
              rx="276"
              ry="132"
              pathLength={1000}
              fill="none"
              stroke="#f5b800"
              strokeWidth="3.8"
              strokeLinecap="round"
              strokeDasharray="190 310 150 350"
              opacity="0.95"
              filter="url(#dualHeroOrbitGlow)"
              className={!prefersReducedMotion ? "animate-golden-orbit-a" : undefined}
              style={{ ["--orbit-start" as string]: 0 }}
            />
            <ellipse
              cx="200"
              cy="200"
              rx="276"
              ry="132"
              pathLength={1000}
              fill="none"
              stroke="#fffbe0"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="55 445 40 460"
              opacity="0.98"
              className={!prefersReducedMotion ? "animate-golden-orbit-a" : undefined}
              style={{ ["--orbit-start" as string]: -135 }}
            />
          </g>
        </svg>

        {/* 3. Wide blurred golden-yellow aura sweeping around all four square edges */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-[10px] z-[5] rounded-[2.65rem] blur-[15px] ${
            !prefersReducedMotion ? "animate-golden-sweep" : ""
          }`}
          style={{
            background:
              "conic-gradient(from var(--golden-angle), rgba(245,176,0,0.18) 0deg, #f59e0b 38deg, #ffd43b 82deg, #fffce0 104deg, #f5a600 130deg, rgba(245,176,0,0.16) 180deg, #f59e0b 224deg, #ffe04d 264deg, #fffce0 286deg, #f59e0b 318deg, rgba(245,176,0,0.18) 360deg)",
          }}
        />

        {/* 4. Crisp high-visibility travelling golden highlight hugging all 4 rounded-square edges */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-[4.5px] z-20 rounded-[2.5rem] p-[4.5px] ${
            !prefersReducedMotion ? "animate-golden-sweep" : ""
          }`}
          style={{
            background:
              "conic-gradient(from var(--golden-angle), rgba(245,180,0,0.28) 0deg, #f59e0b 32deg, #ffd43b 72deg, #fffdf0 96deg, #f5b800 118deg, rgba(245,180,0,0.24) 172deg, #f59e0b 214deg, #ffe047 254deg, #fffdf0 278deg, #f5a600 300deg, rgba(245,180,0,0.28) 360deg)",
            WebkitMask:
              "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor",
            mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            maskComposite: "exclude",
          }}
        />

        {/* 5. Delicate sparkling golden motes */}
        {!prefersReducedMotion &&
          SPARKLES.map((spark, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className={`pointer-events-none absolute z-30 ${spark.className}`}
            />
          ))}

        {/* 6. Rounded-square portrait container preserving user's real photo */}
        <div
          className="relative z-10 h-full w-full overflow-hidden rounded-[2.25rem] border border-[var(--ed-border-strong)] bg-[var(--ed-surface)]"
          style={{ boxShadow: "var(--ed-portrait-shadow)" }}
        >
          {!imageFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolvedSrc}
              alt={`${ownerName} portrait`}
              className="h-full w-full object-cover object-[center_18%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[var(--ed-surface)]">
              <span className="font-script-name text-7xl text-[var(--ed-ink)]">
                {getInitials(ownerName)}
              </span>
            </div>
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-white/[0.04]"
          />
        </div>
      </div>
    </motion.div>
  );
}
