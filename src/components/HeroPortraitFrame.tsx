"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { MapPin } from "lucide-react";

interface HeroPortraitFrameProps {
  ownerName: string;
  location: string;
  avatarUrl: string | null;
}

const FRAME_RADIUS = 38;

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
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [frameSize, setFrameSize] = useState(384);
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
      initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center select-none"
    >
      {/* Premium rounded-square portrait wrapped in a continuous travelling emerald light */}
      <div
        ref={containerRef}
        className="group relative w-[292px] sm:w-[352px] lg:w-[392px] aspect-square"
      >
        {/* Soft understated ambient depth behind frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-6 bg-emerald-500/[0.06] blur-3xl"
          style={{ borderRadius: clampedRadius }}
        />

        {/* Travelling tapered emerald light following the exact rounded-square perimeter */}
        <svg
          aria-hidden="true"
          width={frameSize}
          height={frameSize}
          viewBox={`0 0 ${frameSize} ${frameSize}`}
          className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
        >
          <defs>
            <filter
              id="emeraldPerimeterHalo"
              x="-20%"
              y="-20%"
              width="140%"
              height="140%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur stdDeviation="7" />
            </filter>
            <filter
              id="emeraldPerimeterGlow"
              x="-15%"
              y="-15%"
              width="130%"
              height="130%"
              colorInterpolationFilters="sRGB"
            >
              <feGaussianBlur stdDeviation="2.6" result="blurred" />
              <feMerge>
                <feMergeNode in="blurred" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* All tapered layers share leading edge at path position 150 for a silky comet tail */}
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
                stroke="#10b981"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray="150 850"
                opacity="0.2"
                filter="url(#emeraldPerimeterHalo)"
                className="animate-perimeter-light"
                style={{ ["--dash-start" as string]: 0 }}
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
                stroke="#34d399"
                strokeWidth="4.6"
                strokeLinecap="round"
                strokeDasharray="106 894"
                opacity="0.34"
                filter="url(#emeraldPerimeterGlow)"
                className="animate-perimeter-light"
                style={{ ["--dash-start" as string]: -44 }}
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
                stroke="#10b981"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="62 938"
                opacity="0.72"
                filter="url(#emeraldPerimeterGlow)"
                className="animate-perimeter-light"
                style={{ ["--dash-start" as string]: -88 }}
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
                stroke="#6ee7b7"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeDasharray="28 972"
                opacity="0.92"
                filter="url(#emeraldPerimeterGlow)"
                className="animate-perimeter-light"
                style={{ ["--dash-start" as string]: -122 }}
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
                stroke="#ecfdf5"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeDasharray="8 992"
                opacity="0.96"
                filter="url(#emeraldPerimeterGlow)"
                className="animate-perimeter-light"
                style={{ ["--dash-start" as string]: -142 }}
              />
            </>
          )}
        </svg>

        {/* Occasional delicate pinpoint light motes (never bulky star polygons) */}
        {!prefersReducedMotion && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 right-12 z-30 h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_8px_2px_rgba(16,185,129,0.55)] animate-mote-a"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-12 -left-2 z-30 h-1 w-1 rounded-full bg-emerald-400 shadow-[0_0_7px_2px_rgba(52,211,153,0.5)] animate-mote-b"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-16 -right-1.5 z-30 h-1 w-1 rounded-full bg-emerald-200 shadow-[0_0_6px_2px_rgba(16,185,129,0.45)] animate-mote-c"
            />
          </>
        )}

        {/* Crisp white-bezel rounded-square photo container with refined depth shadow */}
        <div
          className="relative z-10 h-full w-full p-[2.5px]"
          style={{ borderRadius: clampedRadius + 1.5 }}
        >
          <div
            className="relative h-full w-full overflow-hidden border-[3px] border-white bg-[#f3efe7] shadow-[0_30px_60px_-24px_rgba(15,23,18,0.24),0_12px_28px_-16px_rgba(5,150,105,0.16)]"
            style={{ borderRadius: clampedRadius - 1 }}
          >
            {!imageFailed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resolvedSrc}
                alt={`${ownerName} portrait`}
                className="h-full w-full object-cover object-[center_18%] transition-transform duration-700 ease-out group-hover:scale-[1.02]"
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

      {/* Clean minimal name and location caption */}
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
