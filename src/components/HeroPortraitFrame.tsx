"use client";

import { useState } from "react";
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
  const showImage = Boolean(avatarUrl) && failedUrl !== avatarUrl;

  const initials = ownerName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "KJ";

  return (
    <div className="relative w-full max-w-[380px] sm:max-w-[420px] animate-editorial-reveal">
      <div className="relative animate-hero-float">
        {/* Large circular portrait surrounded by ONE thin animated circular line */}
        <div className="relative mx-auto w-[300px] h-[300px] sm:w-[360px] sm:h-[360px] lg:w-[400px] lg:h-[400px] flex items-center justify-center">
          {/* Thin animated circular ring with subtle soft red accents */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-2 rounded-full p-[1.5px] animate-halo-spin"
            style={{
              background:
                "conic-gradient(from 0deg, rgba(226, 221, 211, 0.35) 0deg, rgba(252, 165, 165, 0.78) 75deg, rgba(248, 113, 113, 0.52) 145deg, rgba(226, 221, 211, 0.3) 225deg, rgba(254, 202, 202, 0.72) 300deg, rgba(226, 221, 211, 0.35) 360deg)",
            }}
          >
            <div className="h-full w-full rounded-full bg-[#faf8f5]" />
          </div>

          {/* Crisp minimal editorial frame */}
          <div className="relative h-full w-full rounded-full bg-white p-2.5 border border-[#e7e2d8] shadow-[0_18px_45px_-22px_rgba(23,23,23,0.14)]">
            <div className="relative h-full w-full overflow-hidden rounded-full bg-[#f4efe7] ring-1 ring-inset ring-black/5 flex items-center justify-center">
              {showImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarUrl!}
                  alt={ownerName}
                  onError={() => setFailedUrl(avatarUrl)}
                  className="h-full w-full object-cover object-top scale-[1.01] transition-transform duration-700 hover:scale-[1.04]"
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
              <MapPin className="w-3.5 h-3.5 text-emerald-700" /> {location}
            </span>
          ) : (
            <span className="font-mono-meta text-[11px] text-neutral-600">
              Portfolio & Archive
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
