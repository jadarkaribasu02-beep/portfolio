"use client";

import { useId, useState } from "react";
import { MapPin } from "lucide-react";

interface HeroPortraitFrameProps {
  ownerName: string;
  location: string;
  avatarUrl: string | null;
}

export function HeroPortraitFrame({
  ownerName,
  location,
  avatarUrl,
}: HeroPortraitFrameProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const gradId = useId().replace(/:/g, "");
  const showImage = Boolean(avatarUrl) && failedUrl !== avatarUrl;

  const initials =
    ownerName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "KJ";

  return (
    <div className="relative w-full max-w-[360px] sm:max-w-[400px] lg:max-w-[416px] animate-editorial-reveal">
      {/* Stationary portrait surrounded by a continuous snake-like emerald loading segment */}
      <div className="relative mx-auto w-[290px] h-[290px] sm:w-[350px] sm:h-[350px] lg:w-[390px] lg:h-[390px] flex items-center justify-center">
        {/* SVG Circular Path + Traveling Emerald Snake Segment (no full rotating border) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 420 420"
          className="pointer-events-none absolute -inset-2.5 h-[calc(100%+20px)] w-[calc(100%+20px)] animate-snake-orbit"
        >
          <defs>
            <linearGradient id={`emerald-snake-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6ee7b7" stopOpacity="0.15" />
              <stop offset="55%" stopColor="#10b981" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#059669" stopOpacity="1" />
            </linearGradient>
          </defs>

          {/* Subtle static track */}
          <circle
            cx="210"
            cy="210"
            r="204"
            fill="none"
            stroke="rgba(16, 185, 129, 0.12)"
            strokeWidth="1.5"
          />

          {/* Glowing snake-like emerald green segment */}
          <circle
            cx="210"
            cy="210"
            r="204"
            fill="none"
            stroke={`url(#emerald-snake-${gradId})`}
            strokeWidth="3"
            strokeLinecap="round"
            transform="rotate(-90 210 210)"
            className="animate-snake-arc"
            style={{
              filter:
                "drop-shadow(0 0 6px rgba(16, 185, 129, 0.52)) drop-shadow(0 0 12px rgba(52, 211, 153, 0.28))",
            }}
          />
        </svg>

        {/* Stationary Clean Editorial Frame */}
        <div className="relative h-full w-full rounded-full bg-white p-2.5 border border-[#e7e2d8] shadow-[0_18px_42px_-24px_rgba(23,23,23,0.14)]">
          <div className="relative h-full w-full overflow-hidden rounded-full bg-[#f4efe7] ring-1 ring-inset ring-black/5 flex items-center justify-center">
            {showImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl!}
                alt={ownerName}
                onError={() => setFailedUrl(avatarUrl)}
                className="h-full w-full object-cover object-top"
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-center px-6">
                <span className="font-script-name text-6xl text-neutral-700 select-none">
                  {initials}
                </span>
                <span className="mt-2 text-[11px] font-mono-meta text-neutral-500">
                  Select profile photo in Admin Settings
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Minimal Editorial Nameplate */}
      <div className="relative z-10 -mt-5 mx-auto w-fit max-w-[92%] rounded-full border border-[#e7e2d8] bg-white/95 backdrop-blur-md px-5 py-2 shadow-sm flex items-center gap-3 text-xs">
        <span className="font-display text-base font-semibold tracking-wide text-neutral-900">
          {ownerName}
        </span>
        <span className="h-3 w-px bg-[#e7e2d8]" />
        {location ? (
          <span className="inline-flex items-center gap-1 font-mono-meta text-neutral-600">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" /> {location}
          </span>
        ) : (
          <span className="font-mono-meta text-[11px] text-neutral-600">
            Portfolio &amp; Archive
          </span>
        )}
      </div>
    </div>
  );
}
