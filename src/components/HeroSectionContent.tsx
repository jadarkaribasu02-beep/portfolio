"use client";

import { motion, useReducedMotion } from "framer-motion";
import { FantasyPetals } from "@/components/FantasyPetals";
import { HeroParticles } from "@/components/HeroParticles";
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

  return (
    <section
      id="overview"
      className="scroll-mt-20 relative min-h-[100svh] flex items-center overflow-hidden"
    >
      {/* Full-bleed cinematic fantasy landscape background */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/fantasy-hero-bg.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center scale-[1.01]"
      />

      {/* Gentle readability veil behind left name + smooth pastel feather melting into page below */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_48%_42%_at_22%_46%,rgba(26,64,148,0.28)_0%,transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-36 bg-gradient-to-t from-[#dfeeff] via-[#dfeeff]/45 to-transparent"
      />

      {/* Subtle golden/white glowing motes & drifting pink flower petals */}
      <HeroParticles />
      <FantasyPetals />

      {/* Two-column minimal hero: Name on the left, Rounded-Square Golden Portrait on the right */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 sm:px-8 lg:px-12 pt-28 pb-24 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        <div className="lg:col-span-6 text-center lg:text-left">
          <motion.h1
            initial={shouldAnimate ? "hidden" : false}
            animate={targetState}
            variants={{
              hidden: { opacity: 0, y: 20 },
              shown: {
                opacity: 1,
                y: 0,
                transition: { duration: 0.7, delay: 0.16, ease: [0.22, 1, 0.36, 1] as const },
              },
            }}
            className="font-script-name text-5xl sm:text-6xl lg:text-[4.65rem] font-bold tracking-[0.02em] text-white leading-[1.04] fantasy-hero-name-shadow"
          >
            {ownerName}
          </motion.h1>
        </div>

        <motion.div
          initial={shouldAnimate ? { opacity: 0, y: 22, scale: 0.97 } : false}
          animate={
            revealed
              ? { opacity: 1, y: 0, scale: 1 }
              : { opacity: 0, y: 22, scale: 0.97 }
          }
          transition={{ duration: 0.78, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-6 flex justify-center lg:justify-end lg:pr-8"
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
