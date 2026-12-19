"use client";

import { motion } from "framer-motion";
import { ArrowDown, FileDown } from "lucide-react";
import { scrollToSectionElement } from "@/components/SmoothScrollProvider";

interface HeroMotionAccentProps {
  resumeUrl?: string | null;
}

export function HeroMotionAccent({ resumeUrl }: HeroMotionAccentProps) {
  function scrollToAbout(e: React.MouseEvent<HTMLAnchorElement>) {
    const target = document.getElementById("about");
    if (target) {
      e.preventDefault();
      scrollToSectionElement(target);
      window.history.replaceState(null, "", "/#about");
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-wrap items-center gap-3 pt-1"
    >
      <a
        href="#about"
        onClick={scrollToAbout}
        aria-label="Scroll to About Me section"
        className="group inline-flex items-center gap-3 rounded-full border border-[#e3ddd0] bg-white px-4 py-2.5 shadow-2xs hover:border-emerald-300 transition"
      >
        {/* Subtle breathing emerald indicator */}
        <span className="relative flex h-2.5 w-2.5 items-center justify-center">
          <motion.span
            animate={{ scale: [1, 1.85, 1], opacity: [0.55, 0, 0.55] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute inset-0 rounded-full bg-emerald-400"
          />
          <span className="relative h-2 w-2 rounded-full bg-emerald-600" />
        </span>

        {/* Smooth traveling emerald light track */}
        <span className="relative h-[3px] w-24 sm:w-32 overflow-hidden rounded-full bg-emerald-100/80">
          <motion.span
            animate={{ x: ["-100%", "220%"] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: [0.45, 0, 0.55, 1] }}
            className="absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-emerald-500 to-emerald-300"
          />
        </span>

        <motion.span
          animate={{ y: [0, 3, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          className="text-emerald-700 group-hover:text-emerald-800"
        >
          <ArrowDown className="w-3.5 h-3.5" />
        </motion.span>
      </a>

      {resumeUrl && (
        <a
          href={resumeUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-full border border-[#dcd5c7] bg-white px-4 py-2.5 text-xs font-semibold text-neutral-700 hover:border-emerald-400 hover:text-emerald-800 transition"
        >
          <FileDown className="w-3.5 h-3.5 text-emerald-600" /> Resume
        </a>
      )}
    </motion.div>
  );
}
