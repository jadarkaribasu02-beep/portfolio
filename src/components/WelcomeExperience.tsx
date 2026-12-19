"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDown } from "lucide-react";

const WELCOME_STORAGE_KEY = "karibasu_welcome_seen";

interface WelcomeContextValue {
  revealed: boolean;
  curtainOpen: boolean;
  dismissWelcome: () => void;
}

const WelcomeContext = createContext<WelcomeContextValue>({
  revealed: true,
  curtainOpen: false,
  dismissWelcome: () => {},
});

export function useWelcomeState() {
  return useContext(WelcomeContext);
}

export function WelcomeExperience({
  firstName = "Karibasu",
  children,
}: {
  firstName?: string;
  children: React.ReactNode;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [curtainOpen, setCurtainOpen] = useState(true);
  const [revealed, setRevealed] = useState(false);

  const dismissWelcome = useCallback(() => {
    setCurtainOpen(false);
    setRevealed(true);
    try {
      window.sessionStorage.setItem(WELCOME_STORAGE_KEY, "1");
    } catch {
      // sessionStorage may be blocked in strict privacy contexts
    }
    if (window.__lenis) {
      window.__lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, []);

  // Skip curtain on repeat visits within this browser session or direct hash deep-links
  useEffect(() => {
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(WELCOME_STORAGE_KEY) === "1";
    } catch {
      seen = false;
    }

    if (seen || window.location.hash) {
      setCurtainOpen(false);
      setRevealed(true);
    }
  }, []);

  // Lock background page scroll while curtain covers the viewport
  useEffect(() => {
    if (!curtainOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.__lenis?.stop();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " " || event.key === "ArrowDown") {
        event.preventDefault();
        dismissWelcome();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.__lenis?.start();
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [curtainOpen, dismissWelcome]);

  return (
    <WelcomeContext.Provider value={{ revealed, curtainOpen, dismissWelcome }}>
      <AnimatePresence>
        {curtainOpen && (
          <motion.div
            key="welcome-curtain"
            role="button"
            tabIndex={0}
            aria-label={`Hello! I'm ${firstName}. Click, tap, or press Enter to enter the portfolio.`}
            onClick={dismissWelcome}
            initial={{ y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: { duration: 0.18 } }
                : {
                    y: "-100%",
                    transition: { duration: 0.85, ease: [0.76, 0, 0.24, 1] },
                  }
            }
            className="fixed inset-0 z-[100] flex cursor-pointer select-none flex-col items-center justify-center overflow-hidden bg-[#fbf8f2] px-6 text-center outline-none"
          >
            {/* Soft pastel atmospheric washes — warm cream, sage green, lime butter, lavender & blush */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-28 -left-24 h-[26rem] w-[26rem] rounded-full bg-[#dff3e7]/70 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-28 -right-24 h-[28rem] w-[28rem] rounded-full bg-[#f5f4d4]/75 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-[18%] right-[12%] h-64 w-64 rounded-full bg-[#ece7f7]/65 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-[22%] left-[14%] h-56 w-56 rounded-full bg-[#f8e7ed]/60 blur-3xl"
            />

            {/* Minimal edge decorative geometric accents with subtle floating motion */}
            <motion.span
              aria-hidden="true"
              animate={prefersReducedMotion ? undefined : { y: [0, -10, 0], rotate: [0, 4, 0] }}
              transition={{ duration: 7.2, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute left-[7%] top-[16%] hidden sm:block h-14 w-14 rounded-2xl border border-[#b9dbc6] bg-[#e9f6ee]/70"
            />
            <motion.span
              aria-hidden="true"
              animate={prefersReducedMotion ? undefined : { y: [0, 9, 0] }}
              transition={{ duration: 6.4, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}
              className="pointer-events-none absolute right-[10%] top-[20%] h-8 w-8 sm:h-11 sm:w-11 rounded-full bg-[#f2efc0]/85 border border-[#e3dea0]"
            />
            <motion.span
              aria-hidden="true"
              animate={prefersReducedMotion ? undefined : { y: [0, -8, 0], rotate: [-10, -4, -10] }}
              transition={{ duration: 8.1, repeat: Infinity, ease: "easeInOut", delay: 1.1 }}
              className="pointer-events-none absolute left-[10%] bottom-[20%] h-7 w-20 sm:h-8 sm:w-24 rounded-full border border-[#dfd5f0] bg-[#f2eefb]/80"
            />
            <motion.span
              aria-hidden="true"
              animate={prefersReducedMotion ? undefined : { y: [0, 10, 0], rotate: [12, 18, 12] }}
              transition={{ duration: 7.6, repeat: Infinity, ease: "easeInOut", delay: 0.3 }}
              className="pointer-events-none absolute right-[8%] bottom-[22%] hidden sm:block h-12 w-12 rounded-full border border-[#ecc9d6] bg-[#fbeff3]/80"
            />
            <motion.span
              aria-hidden="true"
              animate={prefersReducedMotion ? undefined : { scale: [1, 1.2, 1], opacity: [0.55, 0.9, 0.55] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute left-[24%] top-[30%] hidden md:block h-2.5 w-2.5 rounded-full bg-emerald-400/75"
            />
            <motion.span
              aria-hidden="true"
              animate={prefersReducedMotion ? undefined : { scale: [1, 1.18, 1], opacity: [0.5, 0.85, 0.5] }}
              transition={{ duration: 5.4, repeat: Infinity, ease: "easeInOut", delay: 1.4 }}
              className="pointer-events-none absolute right-[25%] bottom-[32%] hidden md:block h-3 w-3 rounded-full bg-[#d8d585]/80"
            />

            {/* Balanced Centerpiece Greeting */}
            <div className="relative z-10 flex flex-col items-center">
              <motion.h1
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                className="text-[clamp(4.1rem,13vw,9.2rem)] font-bold tracking-[-0.04em] leading-[0.94] text-[#1f3028]"
              >
                Hello!
              </motion.h1>

              <motion.p
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.72, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="mt-4 sm:mt-5 font-script-name text-[clamp(2.4rem,6vw,4.35rem)] font-bold tracking-[0.015em] text-[#1f5c43] leading-[1.08]"
              >
                I&apos;m {firstName}
              </motion.p>
            </div>

            {/* Subtle Bottom Downward Arrow Cue */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.35 }}
              className="absolute bottom-8 sm:bottom-11 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-[#456153]"
            >
              <span className="text-[11px] font-medium uppercase tracking-[0.22em] opacity-75">
                Tap to explore
              </span>
              <motion.span
                animate={prefersReducedMotion ? undefined : { y: [0, 6, 0] }}
                transition={{ duration: 2.1, repeat: Infinity, ease: "easeInOut" }}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#c6dace] bg-white/70 shadow-2xs"
              >
                <ArrowDown className="h-4 w-4" />
              </motion.span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main portfolio sits directly underneath ready for smooth reveal */}
      {children}
    </WelcomeContext.Provider>
  );
}
