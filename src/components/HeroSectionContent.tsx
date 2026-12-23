"use client";

import { motion, useReducedMotion } from "framer-motion";
import { HeroPortraitFrame } from "@/components/HeroPortraitFrame";
import { useWelcomeState } from "@/components/WelcomeExperience";

interface HeroSectionContentProps {
  ownerName: string;
  headline?: string;
  subheadline?: string;
  availabilityText?: string;
  location?: string;
  avatarUrl: string | null;
  resumeUrl?: string | null;
}

export function HeroSectionContent({
  ownerName,
  location,
  avatarUrl,
}: HeroSectionContentProps) {
  const { revealed } = useWelcomeState();
  const prefersReducedMotion = useReducedMotion();

  const shouldAnimate = !prefersReducedMotion;
  const targetState = revealed ? "shown" : "hidden";
  const nameWords = ownerName.trim().split(/\s+/).filter(Boolean);

  return (
    <section
      id="overview"
      className="scroll-mt-24 relative min-h-[100svh] flex items-center overflow-hidden bg-[var(--ed-bg)]"
    >
      {/* Subtle theme-aware editorial ambient washes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 right-[8%] z-0 h-[34rem] w-[34rem] rounded-full blur-3xl"
        style={{ backgroundColor: "var(--ed-glow-b)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[20%] left-[4%] z-0 h-[30rem] w-[30rem] rounded-full blur-3xl"
        style={{ backgroundColor: "var(--ed-glow-a)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-px"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, var(--ed-border-strong) 50%, transparent 100%)",
        }}
      />

      {/* Two-column minimal editorial hero */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 sm:px-8 lg:px-12 pt-28 pb-20 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-10 items-center">
        {/* Left: Expressive Script Name with staggered masked word reveal */}
        <div className="lg:col-span-6 text-center lg:text-left">
          <h1
            aria-label={ownerName}
            className="font-script-name text-[clamp(4.2rem,9.2vw,7.4rem)] font-normal leading-[0.98] tracking-[0.01em] text-[var(--ed-ink)] transition-colors duration-300"
          >
            {nameWords.map((word, idx) => (
              <span
                key={`${word}-${idx}`}
                className="inline-block overflow-hidden align-bottom py-2 pr-[0.14em]"
              >
                <motion.span
                  className="inline-block will-change-transform"
                  initial={
                    shouldAnimate
                      ? { opacity: 0, y: "58%", scale: 0.985 }
                      : false
                  }
                  animate={
                    targetState === "shown"
                      ? { opacity: 1, y: "0%", scale: 1 }
                      : { opacity: 0, y: "58%", scale: 0.985 }
                  }
                  transition={{
                    duration: shouldAnimate ? 0.95 : 0,
                    delay: shouldAnimate ? 0.14 + idx * 0.18 : 0,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  {word}
                </motion.span>
                {idx < nameWords.length - 1 ? "\u00A0" : ""}
              </span>
            ))}
          </h1>
        </div>

        {/* Right: Rounded-square real portrait wrapped in prominent golden energy border */}
        <motion.div
          initial={shouldAnimate ? { opacity: 0, y: 24, scale: 0.95 } : false}
          animate={
            targetState === "shown"
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: 24, scale: 0.95 }
          }
          transition={{
            duration: shouldAnimate ? 0.9 : 0,
            delay: shouldAnimate ? 0.28 : 0,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="lg:col-span-6 flex justify-center lg:justify-end lg:pr-6"
        >
          <HeroPortraitFrame
            ownerName={ownerName}
            location={location}
            avatarUrl={avatarUrl}
          />
        </motion.div>
      </div>
    </section>
  );
}
