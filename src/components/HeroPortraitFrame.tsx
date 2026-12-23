"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface HeroPortraitFrameProps {
  ownerName: string;
  location?: string;
  avatarUrl: string | null;
}

const SPARKLES = [
  {
    className:
      "-top-5 right-10 h-2 w-2 rounded-full bg-[#fffbe0] shadow-[0_0_14px_4px_rgba(255,196,0,0.95)] animate-golden-spark-a",
  },
  {
    className:
      "top-4 -right-6 h-2.5 w-2.5 rounded-full bg-[#ffdf52] shadow-[0_0_16px_5px_rgba(255,184,0,0.9)] animate-golden-spark-b",
  },
  {
    className:
      "top-1/4 -left-7 h-2 w-2 rounded-full bg-[#fff7c2] shadow-[0_0_14px_4px_rgba(255,204,24,0.92)] animate-golden-spark-c",
  },
  {
    className:
      "bottom-16 -right-7 h-2 w-2 rounded-full bg-[#ffd43b] shadow-[0_0_14px_4px_rgba(245,166,0,0.9)] animate-golden-spark-a",
  },
  {
    className:
      "bottom-6 -left-6 h-2.5 w-2.5 rounded-full bg-[#fffbe0] shadow-[0_0_16px_5px_rgba(255,196,0,0.95)] animate-golden-spark-b",
  },
  {
    className:
      "-bottom-4 left-16 h-2 w-2 rounded-full bg-[#ffe066] shadow-[0_0_14px_4px_rgba(255,184,0,0.92)] animate-golden-spark-c",
  },
  {
    className:
      "-top-3 left-14 h-2 w-2 rounded-sm bg-[#fffef0] shadow-[0_0_12px_3px_rgba(255,216,76,0.95)] animate-golden-glint",
  },
  {
    className:
      "bottom-24 -left-4 h-1.5 w-1.5 rounded-sm bg-[#fff8c4] shadow-[0_0_10px_3px_rgba(255,204,36,0.9)] animate-golden-glint",
  },
  {
    className:
      "top-1/2 -right-5 h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_12px_4px_rgba(255,216,76,0.95)] animate-golden-spark-c",
  },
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
      initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.92, y: 14 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex flex-col items-center justify-center select-none"
    >
      <div className="group relative w-[264px] sm:w-[330px] lg:w-[386px] aspect-square">
        {/* 1. Prominent warm golden ambient halo radiating behind all 4 edges */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-10 z-0 rounded-[3.2rem] bg-[radial-gradient(circle_at_50%_50%,rgba(255,204,0,0.52)_0%,rgba(255,180,20,0.28)_44%,rgba(255,228,132,0.1)_64%,transparent_78%)] blur-2xl animate-golden-aura"
        />

        {/* 2. Sweeping tilted outer golden energy orbits for cinematic fantasy depth */}
        <svg
          aria-hidden="true"
          viewBox="-140 -100 680 600"
          className="pointer-events-none absolute -inset-[26%] z-[1] h-[152%] w-[152%] overflow-visible"
        >
          <defs>
            <filter
              id="goldenOrbitHeavy"
              x="-35%"
              y="-35%"
              width="170%"
              height="170%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur stdDeviation="9" />
            </filter>
            <filter
              id="goldenOrbitCrisp"
              x="-25%"
              y="-25%"
              width="150%"
              height="150%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur stdDeviation="2.6" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Primary tilted orbital ring (-20 deg) */}
          <g transform="rotate(-20 200 200)">
            <ellipse
              cx="200"
              cy="200"
              rx="288"
              ry="126"
              fill="none"
              stroke="#ffd43b"
              strokeWidth="2.2"
              opacity="0.58"
            />
            <ellipse
              cx="200"
              cy="200"
              rx="288"
              ry="126"
              pathLength={1000}
              fill="none"
              stroke="#ffaa00"
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray="240 260 220 280"
              opacity="0.58"
              filter="url(#goldenOrbitHeavy)"
              className={!prefersReducedMotion ? "animate-golden-orbit-a" : undefined}
              style={{ ["--orbit-start" as string]: 0 }}
            />
            <ellipse
              cx="200"
              cy="200"
              rx="288"
              ry="126"
              pathLength={1000}
              fill="none"
              stroke="#ffe047"
              strokeWidth="5.2"
              strokeLinecap="round"
              strokeDasharray="210 290 180 320"
              opacity="0.96"
              filter="url(#goldenOrbitCrisp)"
              className={!prefersReducedMotion ? "animate-golden-orbit-a" : undefined}
              style={{ ["--orbit-start" as string]: -30 }}
            />
            <ellipse
              cx="200"
              cy="200"
              rx="288"
              ry="126"
              pathLength={1000}
              fill="none"
              stroke="#fffde0"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="75 425 55 445"
              opacity="1"
              filter="url(#goldenOrbitCrisp)"
              className={!prefersReducedMotion ? "animate-golden-orbit-a" : undefined}
              style={{ ["--orbit-start" as string]: -165 }}
            />
          </g>

          {/* Counter-tilted secondary orbital ribbon (+15 deg) */}
          <g transform="rotate(15 200 200)">
            <ellipse
              cx="200"
              cy="200"
              rx="264"
              ry="152"
              fill="none"
              stroke="#ffe066"
              strokeWidth="1.6"
              opacity="0.45"
            />
            <ellipse
              cx="200"
              cy="200"
              rx="264"
              ry="152"
              pathLength={1000}
              fill="none"
              stroke="#ffb703"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray="175 325 145 355"
              opacity="0.48"
              filter="url(#goldenOrbitHeavy)"
              className={!prefersReducedMotion ? "animate-golden-orbit-b" : undefined}
              style={{ ["--orbit-start" as string]: -120 }}
            />
            <ellipse
              cx="200"
              cy="200"
              rx="264"
              ry="152"
              pathLength={1000}
              fill="none"
              stroke="#fff3b0"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray="130 370 100 400"
              opacity="0.92"
              filter="url(#goldenOrbitCrisp)"
              className={!prefersReducedMotion ? "animate-golden-orbit-b" : undefined}
              style={{ ["--orbit-start" as string]: -155 }}
            />
          </g>
        </svg>

        {/* 3. Soft glowing blurred golden sweep hugging ALL FOUR rounded-square edges */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-[8px] z-[5] rounded-[2.65rem] blur-[12px] opacity-95 ${
            !prefersReducedMotion ? "animate-golden-sweep" : ""
          }`}
          style={{
            background:
              "conic-gradient(from var(--golden-angle), rgba(255,190,0,0.22) 0deg, #ffae00 42deg, #ffdf40 82deg, #fffce0 104deg, #ffbf1a 130deg, rgba(255,190,0,0.18) 180deg, #f59e0b 224deg, #ffe04d 264deg, #fffce0 286deg, #ffaa00 318deg, rgba(255,190,0,0.22) 360deg)",
          }}
        />

        {/* 4. Crisp bright moving golden-yellow energy ring travelling cleanly around all 4 edges */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -inset-[4.5px] z-20 rounded-[2.55rem] p-[4px] ${
            !prefersReducedMotion ? "animate-golden-sweep" : ""
          }`}
          style={{
            background:
              "conic-gradient(from var(--golden-angle), rgba(255,232,140,0.32) 0deg, #ffae00 36deg, #ffe047 76deg, #ffffff 98deg, #ffd43b 116deg, rgba(255,232,140,0.25) 172deg, #ff9f0a 216deg, #ffe55c 256deg, #ffffff 278deg, #ffc414 298deg, rgba(255,232,140,0.32) 360deg)",
            WebkitMask:
              "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor",
            mask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            maskComposite: "exclude",
          }}
        />

        {/* 5. Sparkling golden particles orbiting outside the frame */}
        {!prefersReducedMotion &&
          SPARKLES.map((spark, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className={`pointer-events-none absolute z-30 ${spark.className}`}
            />
          ))}

        {/* 6. Clean rounded-square glass photograph container (reuses dynamic Supabase photo) */}
        <div className="relative z-10 h-full w-full overflow-hidden rounded-[2.3rem] border-2 border-white/90 bg-white/18 backdrop-blur-md shadow-[0_0_40px_rgba(255,202,40,0.48),0_26px_64px_-18px_rgba(20,44,114,0.48),inset_0_1px_1px_rgba(255,255,255,0.92)]">
          {!imageFailed ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolvedSrc}
              alt={`${ownerName} portrait`}
              className="h-full w-full object-cover object-[center_18%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-sky-200/35 via-white/25 to-pink-200/35 backdrop-blur-xl">
              <span className="font-display text-6xl font-semibold tracking-tight text-white drop-shadow-md">
                {getInitials(ownerName)}
              </span>
            </div>
          )}

          {/* Very subtle glass corner highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.18)_0%,rgba(255,255,255,0.02)_34%,transparent_60%,rgba(255,212,92,0.14)_100%)]"
          />
        </div>
      </div>
    </motion.div>
  );
}
