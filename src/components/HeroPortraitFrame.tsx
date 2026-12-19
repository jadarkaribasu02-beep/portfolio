"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MapPin } from "lucide-react";

interface HeroPortraitFrameProps {
  ownerName: string;
  location: string;
  avatarUrl: string | null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "KJ";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function HeroPortraitFrame({
  ownerName,
  location,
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
      initial={prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center select-none"
    >
      {/* Premium stationary rounded-square portrait with travelling emerald border spark */}
      <div className="group relative w-[276px] sm:w-[324px] lg:w-[356px] aspect-square">
        {/* Soft understated ambient depth behind the squircle frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 rounded-[12%] bg-emerald-500/[0.06] blur-2xl"
        />

        {/* Travelling emerald spark SVG perimeter */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 400"
          className="pointer-events-none absolute inset-0 h-full w-full z-20"
        >
          <defs>
            <linearGradient
              id="squircleSparkGrad"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#a7f3d0" />
              <stop offset="50%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
            <filter
              id="squircleSparkGlow"
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
            >
              <feGaussianBlur stdDeviation="2.8" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle static guide line */}
          <rect
            x="4"
            y="4"
            width="392"
            height="392"
            rx="44"
            ry="44"
            fill="none"
            stroke="#e4ded2"
            strokeWidth="1.15"
            opacity="0.85"
          />

          {/* Soft glowing trail behind the spark */}
          <rect
            x="4"
            y="4"
            width="392"
            height="392"
            rx="44"
            ry="44"
            pathLength={1000}
            fill="none"
            stroke="url(#squircleSparkGrad)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="86 914"
            opacity="0.34"
            filter="url(#squircleSparkGlow)"
            className="animate-squircle-spark"
          />

          {/* Focused bright spark segment gliding around rounded corners */}
          <rect
            x="4"
            y="4"
            width="392"
            height="392"
            rx="44"
            ry="44"
            pathLength={1000}
            fill="none"
            stroke="url(#squircleSparkGrad)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="34 966"
            filter="url(#squircleSparkGlow)"
            className="animate-squircle-spark"
          />
        </svg>

        {/* Occasional tiny sparkling accents near the border */}
        {!prefersReducedMotion ? (
          <>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="pointer-events-none absolute -top-1.5 right-9 z-30 h-3.5 w-3.5 text-emerald-500 animate-border-sparkle"
            >
              <path
                fill="currentColor"
                d="M12 1L14.3 9.7L23 12L14.3 14.3L12 23L9.7 14.3L1 12L9.7 9.7Z"
              />
            </svg>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="pointer-events-none absolute top-11 -right-1.5 z-30 h-2.5 w-2.5 text-emerald-400 animate-border-sparkle-slow"
            >
              <path
                fill="currentColor"
                d="M12 2L14 10L22 12L14 14L12 22L10 14L2 12L10 10Z"
              />
            </svg>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="pointer-events-none absolute bottom-10 -left-1.5 z-30 h-3 w-3 text-emerald-500/90 animate-border-sparkle-delayed"
            >
              <path
                fill="currentColor"
                d="M12 1.5L14.1 9.9L22.5 12L14.1 14.1L12 22.5L9.9 14.1L1.5 12L9.9 9.9Z"
              />
            </svg>
          </>
        ) : null}

        {/* Thin white frame + soft depth shadow */}
        <div
          className="relative z-10 h-full w-full p-[6px]"
          style={{ borderRadius: "10.8%" }}
        >
          <div
            className="relative h-full w-full overflow-hidden border-[3px] border-white bg-[#f3efe7] ring-1 ring-[#e5dfd3]/90 shadow-[0_22px_48px_-18px_rgba(17,24,20,0.16),0_8px_20px_-10px_rgba(5,150,105,0.12)]"
            style={{ borderRadius: "10.4%" }}
          >
            {!imageFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolvedSrc}
                alt={`${ownerName} portrait`}
                className="h-full w-full object-cover object-[center_20%] transition-transform duration-700 ease-out group-hover:scale-[1.02]"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-50 via-[#faf8f5] to-stone-100">
                <span className="font-display text-6xl font-semibold tracking-tight text-emerald-900/75">
                  {getInitials(ownerName)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Clean minimal name and location layout beneath portrait */}
      <div className="mt-5 flex flex-col items-center text-center">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-neutral-800">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.55)]"
          />
          <span>{ownerName}</span>
        </div>
        {location ? (
          <div className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500">
            <MapPin className="h-3.5 w-3.5 text-emerald-600/80" />
            <span>{location}</span>
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}
