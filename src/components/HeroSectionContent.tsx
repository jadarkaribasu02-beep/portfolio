"use client";

import { motion, useReducedMotion } from "framer-motion";
import { HeroMotionAccent } from "@/components/HeroMotionAccent";
import { HeroParticles } from "@/components/HeroParticles";
import { HeroPortraitFrame } from "@/components/HeroPortraitFrame";
import { useWelcomeState } from "@/components/WelcomeExperience";

interface HeroSectionContentProps {
  ownerName: string;
  headline: string;
  subheadline: string;
  availabilityText: string;
  location: string;
  avatarUrl: string | null;
  resumeUrl: string | null;
}

export function HeroSectionContent({
  ownerName,
  headline,
  subheadline,
  availabilityText,
  location,
  avatarUrl,
  resumeUrl,
}: HeroSectionContentProps) {
  const { revealed } = useWelcomeState();
  const prefersReducedMotion = useReducedMotion();

  const shouldAnimate = !prefersReducedMotion;
  const targetState = revealed ? "shown" : "hidden";

  const fadeUp = (delay: number) => ({
    initial: shouldAnimate ? "hidden" : false,
    animate: targetState,
    variants: {
      hidden: { opacity: 0, y: 20 },
      shown: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] as const },
      },
    },
  });

  return (
    <section
      id="overview"
      className="scroll-mt-20 relative overflow-hidden border-b border-[#e7e2d8] bg-gradient-to-b from-white via-[#faf8f5] to-[#faf8f5]"
    >
      <HeroParticles />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
        <div className="lg:col-span-7 space-y-6">
          {availabilityText && (
            <motion.div
              {...fadeUp(0.08)}
              className="inline-flex items-center gap-2 rounded-full border border-emerald-200/80 bg-emerald-50/75 px-3.5 py-1 text-xs font-medium text-emerald-900"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              <span>{availabilityText}</span>
            </motion.div>
          )}

          {/* Staggered Name Typography */}
          <div className="space-y-3">
            <motion.div {...fadeUp(0.16)} className="flex items-center gap-3">
              <span className="h-px w-8 bg-emerald-600/50" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-neutral-500">
                Personal Portfolio
              </span>
            </motion.div>

            <motion.h1
              {...fadeUp(0.24)}
              className="font-script-name text-5xl sm:text-6xl lg:text-[4.65rem] font-bold tracking-[0.02em] text-neutral-900 leading-[1.04]"
            >
              {ownerName}
            </motion.h1>

            <motion.p
              {...fadeUp(0.32)}
              className="text-lg sm:text-xl font-medium tracking-tight text-neutral-800 pt-0.5"
            >
              {headline}
            </motion.p>
          </div>

          {subheadline && (
            <motion.p
              {...fadeUp(0.4)}
              className="text-base sm:text-lg text-neutral-600 leading-relaxed max-w-2xl"
            >
              {subheadline}
            </motion.p>
          )}

          <motion.div {...fadeUp(0.48)}>
            <HeroMotionAccent resumeUrl={resumeUrl} />
          </motion.div>
        </div>

        {/* Rounded-Square Dynamic Hero Portrait Frame revealed gracefully */}
        <motion.div
          initial={shouldAnimate ? { opacity: 0, y: 24, scale: 0.975 } : false}
          animate={
            revealed
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: 24, scale: 0.975 }
          }
          transition={{ duration: 0.72, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5 flex justify-center lg:justify-end"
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
