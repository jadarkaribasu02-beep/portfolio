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
            className="fixed inset-0 z-[100] flex cursor-pointer select-none flex-col items-center justify-center overflow-hidden bg-[#0b0d10] px-6 text-center outline-none"
          >
            {/* Subtle dark editorial radial ambient lighting */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -left-24 h-[28rem] w-[28rem] rounded-full bg-[#7fb398]/[0.07] blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-28 -right-24 h-[28rem] w-[28rem] rounded-full bg-[#ffd447]/[0.05] blur-3xl"
            />

            {/* Expressive Typographic Greeting: Bold Sans + Script + Italic Serif */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="overflow-hidden pb-1">
                <motion.h1
                  initial={prefersReducedMotion ? false : { opacity: 0, y: "60%" }}
                  animate={{ opacity: 1, y: "0%" }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                  className="font-display text-[clamp(4.2rem,13vw,9.4rem)] font-extrabold tracking-[-0.045em] leading-[0.94] text-[#f5f0e6]"
                >
                  Hello!
                </motion.h1>
              </div>

              <div className="overflow-hidden pt-2 pb-1">
                <motion.p
                  initial={prefersReducedMotion ? false : { opacity: 0, y: "65%" }}
                  animate={{ opacity: 1, y: "0%" }}
                  transition={{ duration: 0.85, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="font-serif-editorial italic text-[clamp(1.6rem,3.6vw,2.6rem)] text-[#9fc9b2] leading-tight"
                >
                  I&apos;m{" "}
                  <span className="not-italic font-script-name text-[clamp(2.8rem,6.8vw,5rem)] text-[#f5f0e6] align-middle ml-1.5">
                    {firstName}
                  </span>
                </motion.p>
              </div>
            </div>

            {/* Subtle Bottom Downward Arrow Cue */}
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.28 }}
              className="absolute bottom-8 sm:bottom-11 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 text-[#b9b5ab]"
            >
              <span className="text-[10px] font-mono-meta uppercase tracking-[0.26em] opacity-80">
                Enter
              </span>
              <motion.span
                animate={prefersReducedMotion ? undefined : { y: [0, 6, 0] }}
                transition={{ duration: 2.1, repeat: Infinity, ease: "easeInOut" }}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] backdrop-blur-md"
              >
                <ArrowDown className="h-4 w-4 text-[#8cc2a6]" />
              </motion.span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {children}
    </WelcomeContext.Provider>
  );
}
