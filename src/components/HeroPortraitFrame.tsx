"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface HeroPortraitFrameProps {
  ownerName: string;
  location?: string;
  avatarUrl: string | null;
}

const SPARKLES = [
  { className: "-top-4 right-12 h-2 w-2 rounded-full bg-[#fffbe0] shadow-[0_0_16px_5px_rgba(255,200,0,0.95)] animate-golden-spark-a" },
  { className: "top-6 -right-6 h-2.5 w-2.5 rounded-full bg-[#ffe047] shadow-[0_0_18px_6px_rgba(255,180,0,0.92)] animate-golden-spark-b" },
  { className: "top-1/4 -left-7 h-2 w-2 rounded-full bg-[#fff7c2] shadow-[0_0_14px_4px_rgba(255,204,24,0.9)] animate-golden-spark-c" },
  { className: "bottom-16 -right-7 h-2 w-2 rounded-full bg-[#ffd43b] shadow-[0_0_16px_5px_rgba(245,166,0,0.92)] animate-golden-spark-a" },
  { className: "bottom-6 -left-6 h-2.5 w-2.5 rounded-full bg-[#fffbe0] shadow-[0_0_18px_5px_rgba(255,196,0,0.95)] animate-golden-spark-b" },
  { className: "-bottom-4 left-16 h-2 w-2 rounded-full bg-[#ffe066] shadow-[0_0_14px_4px_rgba(255,184,0,0.92)] animate-golden-spark-c" },
  { className: "-top-3 left-14 h-2 w-2 rounded-[2px] bg-[#fffef0] shadow-[0_0_14px_4px_rgba(255,216,76,0.98)] animate-golden-glint" },
  { className: "bottom-24 -left-4 h-1.5 w-1.5 rounded-[2px] bg-[#fff8c4] shadow-[0_0_12px_3px_rgba(255,204,36,0.92)] animate-golden-glint" },
  { className: "top-1/2 -right-5 h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_14px_4px_rgba(255,216,76,0.96)] animate-golden-spark-c" },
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
        {/* 1. Prominent warm golden external ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-12 z-0 rounded-[3.4rem] bg-[radial-gradient(circle_at_50%_50%,rgba(255,204,0,0.42)_0%,rgba(245,158,11,0.22)_42%,rgba(255,212,71,0.06)_64%,transparent_78%)] blur-3xl animate-golden-aura"
        />

        {/* 2. Subtle tilted golden energy trail arc orbiting outside */}
        <svg
          aria-hidden="true"
          viewBox="-140 -100 680 600"
          className="pointer-events-none absolute -inset-[22%] z-[1] h-[144%] w-[144%] overflow-visible"
        >
          <defs>
            <filter
              id="darkHeroOrbitGlow"
              x="-35%"
              y="-35%"
              width="170%"
              height="170%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur stdDeviation="5" result="b" />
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
              stroke="rgba(255,212,71,0.2)"
              strokeWidth="1.2"
            />
            <ellipse
              cx="200"
              cy="200"
              rx="276"
              ry="132"
              pathLength={1000}
              fill="none"
              stroke="#ffd43b"
              strokeWidth="3.6"
              strokeLinecap="round"
              strokeDasharray="190 310 150 350"
              opacity="0.95"
              filter="url(#darkHeroOrbitGlow)"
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
              stroke="#fffde0"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="55 445 40 460"
              opacity="1"
              className={!prefersReducedMotion ? "animate-golden-orbit-a" : undefined}
              style={{ ["--orbit-start" as string]: -135 }}
            />
          </g>
        </svg>

        {/* 3. Wide blurred golden-yellow aura sweeping around all four square edges */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-[10px] z-[5] rounded-[2.65rem] blur-[16px] ${
            !prefersReducedMotion ? "animate-golden-sweep" : ""
          }`}
          style={{
            background:
              "conic-gradient(from var(--golden-angle), rgba(255,190,0,0.16) 0deg, #ff9f0a 38deg, #ffe047 82deg, #fffce0 104deg, #ffbf1a 130deg, rgba(255,190,0,0.14) 180deg, #f59e0b 224deg, #ffe04d 264deg, #fffce0 286deg, #ffaa00 318deg, rgba(255,190,0,0.16) 360deg)",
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
              "conic-gradient(from var(--golden-angle), rgba(255,212,71,0.22) 0deg, #ff9f0a 32deg, #ffe047 72deg, #ffffff 96deg, #ffd43b 118deg, rgba(255,212,71,0.18) 172deg, #ff9f0a 214deg, #ffe55c 254deg, #ffffff 278deg, #ffc414 300deg, rgba(255,212,71,0.22) 360deg)",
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
        <div className="relative z-10 h-full w-full overflow-hidden rounded-[2.25rem] border border-white/25 bg-[#12161d] shadow-[0_0_42px_-4px_rgba(255,204,40,0.45),0_30px_70px_-20px_rgba(0,0,0,0.85)]">
          {!imageFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolvedSrc}
              alt={`${ownerName} portrait`}
              className="h-full w-full object-cover object-[center_18%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#181e28] via-[#12161d] to-[#0e1116]">
              <span className="font-script-name text-7xl text-[#f3efe7]/90">
                {getInitials(ownerName)}
              </span>
            </div>
          )}

          {/* Subtle dark bottom vignette to ground portrait inside dark editorial frame */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0d10]/32 via-transparent to-white/[0.04]"
          />
        </div>
      </div>
    </motion.div>
  );
}
