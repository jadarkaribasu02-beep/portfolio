"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface HeroPortraitFrameProps {
  ownerName: string;
  location?: string;
  avatarUrl: string | null;
}

const FRAME_RADIUS = 38;

const SPARKLES = [
  { className: "-top-4 right-10 h-1.5 w-1.5 bg-[#fff9cf] shadow-[0_0_10px_3px_rgba(255,212,92,0.85)] animate-golden-spark-a" },
  { className: "top-6 -right-8 h-2 w-2 bg-[#ffe07d] shadow-[0_0_12px_3px_rgba(255,204,70,0.85)] animate-golden-spark-b" },
  { className: "top-24 -left-10 h-1.5 w-1.5 bg-[#fff6c2] shadow-[0_0_10px_2px_rgba(255,215,96,0.8)] animate-golden-spark-c" },
  { className: "bottom-20 -right-7 h-1.5 w-1.5 bg-[#ffd86b] shadow-[0_0_10px_3px_rgba(245,180,52,0.75)] animate-golden-spark-a" },
  { className: "bottom-8 -left-9 h-2 w-2 bg-[#fff9cf] shadow-[0_0_12px_3px_rgba(255,214,96,0.88)] animate-golden-spark-b" },
  { className: "-bottom-3 left-14 h-1.5 w-1.5 bg-[#ffe596] shadow-[0_0_10px_2px_rgba(255,208,76,0.82)] animate-golden-spark-c" },
  { className: "top-1/3 -left-5 h-1 w-1 bg-white shadow-[0_0_8px_2px_rgba(255,232,160,0.9)] animate-golden-spark-a" },
  { className: "bottom-1/3 -right-4 h-1 w-1 bg-white shadow-[0_0_8px_2px_rgba(255,232,160,0.9)] animate-golden-spark-c" },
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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [frameSize, setFrameSize] = useState(380);
  const [imageFailed, setImageFailed] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    setImageFailed(false);
  }, [avatarUrl]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next > 0) setFrameSize(next);
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const resolvedSrc = avatarUrl || "/images/owner-portrait.jpg";
  const inset = 1.5;
  const rectDim = Math.max(40, frameSize - inset * 2);
  const clampedRadius = Math.min(FRAME_RADIUS, rectDim / 4);

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex flex-col items-center justify-center select-none"
    >
      {/* Wrapper leaves generous breathing room for the sweeping tilted golden orbits */}
      <div
        ref={containerRef}
        className="group relative w-[256px] sm:w-[324px] lg:w-[382px] aspect-square"
      >
        {/* Warm golden-yellow ambient glow softly haloing behind the rounded square */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-8 z-0 rounded-[3rem] bg-[radial-gradient(circle_at_50%_58%,rgba(255,214,92,0.42)_0%,rgba(255,196,84,0.18)_42%,transparent_72%)] blur-2xl animate-golden-aura"
        />

        {/* Back layer: Sweeping tilted golden orbital energy ribbons passing outside the glass square */}
        <svg
          aria-hidden="true"
          viewBox="-140 -100 680 600"
          className="pointer-events-none absolute -inset-[28%] z-[1] h-[156%] w-[156%] overflow-visible"
        >
          <defs>
            <filter
              id="goldenOrbitBlurWide"
              x="-30%"
              y="-30%"
              width="160%"
              height="160%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur stdDeviation="8" />
            </filter>
            <filter
              id="goldenOrbitBlurSoft"
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur stdDeviation="2.8" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <linearGradient id="goldenRingTintA" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff7c2" stopOpacity="0.88" />
              <stop offset="48%" stopColor="#ffd147" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.4" />
            </linearGradient>
            <linearGradient id="goldenRingTintB" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffefaa" stopOpacity="0.7" />
              <stop offset="55%" stopColor="#fbbf24" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#fde68a" stopOpacity="0.18" />
            </linearGradient>
          </defs>

          {/* Primary tilted orbital path (-22 deg) */}
          <g transform="rotate(-22 200 200)">
            {/* Continuous delicate hairline orbit guide */}
            <ellipse
              cx="200"
              cy="200"
              rx="288"
              ry="124"
              fill="none"
              stroke="url(#goldenRingTintA)"
              strokeWidth="1.4"
              opacity="0.45"
            />
            {/* Soft wide golden glow aura */}
            <ellipse
              cx="200"
              cy="200"
              rx="288"
              ry="124"
              pathLength={1000}
              fill="none"
              stroke="#fbbf24"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray="240 260 180 320"
              opacity="0.34"
              filter="url(#goldenOrbitBlurWide)"
              className={!prefersReducedMotion ? "animate-golden-orbit-a" : undefined}
              style={{ ["--orbit-start" as string]: 0 }}
            />
            {/* Crisp luminous golden energy stream */}
            <ellipse
              cx="200"
              cy="200"
              rx="288"
              ry="124"
              pathLength={1000}
              fill="none"
              stroke="#ffe074"
              strokeWidth="3.8"
              strokeLinecap="round"
              strokeDasharray="190 310 140 360"
              opacity="0.92"
              filter="url(#goldenOrbitBlurSoft)"
              className={!prefersReducedMotion ? "animate-golden-orbit-a" : undefined}
              style={{ ["--orbit-start" as string]: -40 }}
            />
            {/* White-hot pale gold leading spark core */}
            <ellipse
              cx="200"
              cy="200"
              rx="288"
              ry="124"
              pathLength={1000}
              fill="none"
              stroke="#fffbe0"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="58 442 42 458"
              opacity="0.98"
              filter="url(#goldenOrbitBlurSoft)"
              className={!prefersReducedMotion ? "animate-golden-orbit-a" : undefined}
              style={{ ["--orbit-start" as string]: -172 }}
            />
          </g>

          {/* Secondary counter-tilted orbital energy ribbon (+16 deg) */}
          <g transform="rotate(16 200 200)">
            <ellipse
              cx="200"
              cy="200"
              rx="264"
              ry="152"
              fill="none"
              stroke="url(#goldenRingTintB)"
              strokeWidth="1"
              opacity="0.32"
            />
            <ellipse
              cx="200"
              cy="200"
              rx="264"
              ry="152"
              pathLength={1000}
              fill="none"
              stroke="#fcd34d"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeDasharray="150 350 120 380"
              opacity="0.28"
              filter="url(#goldenOrbitBlurWide)"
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
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeDasharray="110 390 85 415"
              opacity="0.82"
              filter="url(#goldenOrbitBlurSoft)"
              className={!prefersReducedMotion ? "animate-golden-orbit-b" : undefined}
              style={{ ["--orbit-start" as string]: -160 }}
            />
          </g>
        </svg>

        {/* Rounded-square perimeter glowing golden comet trace directly around the frame border */}
        <svg
          aria-hidden="true"
          width={frameSize}
          height={frameSize}
          viewBox={`0 0 ${frameSize} ${frameSize}`}
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
        >
          <defs>
            <filter
              id="goldenPerimeterHalo"
              x="-22%"
              y="-22%"
              width="144%"
              height="144%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur stdDeviation="8" />
            </filter>
            <filter
              id="goldenPerimeterGlow"
              x="-16%"
              y="-16%"
              width="132%"
              height="132%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur stdDeviation="2.6" result="blurred" />
              <feMerge>
                <feMergeNode in="blurred" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle golden rim outline hugging the entire glass rounded-square edge */}
          <rect
            x={inset}
            y={inset}
            width={rectDim}
            height={rectDim}
            rx={clampedRadius}
            ry={clampedRadius}
            fill="none"
            stroke="#ffe899"
            strokeWidth="1.5"
            opacity="0.58"
          />

          {/* Dual opposing golden light comets orbiting cleanly around the outside edges */}
          {!prefersReducedMotion && (
            <>
              <rect
                x={inset}
                y={inset}
                width={rectDim}
                height={rectDim}
                rx={clampedRadius}
                ry={clampedRadius}
                pathLength={1000}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray="190 310 190 310"
                opacity="0.32"
                filter="url(#goldenPerimeterHalo)"
                className="animate-golden-orbit-a"
                style={{ ["--orbit-start" as string]: 0 }}
              />
              <rect
                x={inset}
                y={inset}
                width={rectDim}
                height={rectDim}
                rx={clampedRadius}
                ry={clampedRadius}
                pathLength={1000}
                fill="none"
                stroke="#ffd54f"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeDasharray="140 360 140 360"
                opacity="0.9"
                filter="url(#goldenPerimeterGlow)"
                className="animate-golden-orbit-a"
                style={{ ["--orbit-start" as string]: -50 }}
              />
              <rect
                x={inset}
                y={inset}
                width={rectDim}
                height={rectDim}
                rx={clampedRadius}
                ry={clampedRadius}
                pathLength={1000}
                fill="none"
                stroke="#fffbe0"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="42 458 42 458"
                opacity="0.98"
                filter="url(#goldenPerimeterGlow)"
                className="animate-golden-orbit-a"
                style={{ ["--orbit-start" as string]: -148 }}
              />
            </>
          )}
        </svg>

        {/* Delicate floating golden sparkles around the energy trail */}
        {!prefersReducedMotion &&
          SPARKLES.map((spark, idx) => (
            <span
              key={idx}
              aria-hidden="true"
              className={`pointer-events-none absolute z-30 rounded-full ${spark.className}`}
            />
          ))}

        {/* Clean rounded-square glass photograph container (reuses dynamic Supabase photo) */}
        <div
          className="relative z-10 h-full w-full p-[3px]"
          style={{ borderRadius: clampedRadius + 2 }}
        >
          <div
            className="relative h-full w-full overflow-hidden border-2 border-white/85 bg-white/18 backdrop-blur-md shadow-[0_0_32px_-4px_rgba(255,212,92,0.52),0_26px_64px_-20px_rgba(24,48,118,0.44),inset_0_1px_1px_rgba(255,255,255,0.85)]"
            style={{ borderRadius: clampedRadius - 1 }}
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
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-sky-200/35 via-white/25 to-pink-200/35 backdrop-blur-xl">
                <span className="font-display text-6xl font-semibold tracking-tight text-white drop-shadow-md">
                  {getInitials(ownerName)}
                </span>
              </div>
            )}

            {/* Very soft translucent top glass sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.2)_0%,rgba(255,255,255,0.03)_36%,transparent_60%,rgba(255,216,112,0.12)_100%)]"
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
