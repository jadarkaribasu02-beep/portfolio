"use client";

import { motion } from "framer-motion";
import { Code2, Cpu, GraduationCap, Layers } from "lucide-react";

const FOCUS_PILLS = [
  { label: "JIT Davanagere", icon: GraduationCap },
  { label: "Web Development", icon: Code2 },
  { label: "DSA & Problem Solving", icon: Cpu },
  { label: "Building Projects", icon: Layers },
];

export function AboutSection({ location }: { location?: string }) {
  return (
    <section
      id="about"
      className="scroll-mt-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="rounded-3xl border border-[#e7e2d8] bg-white p-6 sm:p-10 shadow-2xs"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-4 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <span className="h-px w-6 bg-rose-400/70" />
              <span className="text-xs font-mono-meta uppercase tracking-wider text-neutral-500">
                About Me
              </span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl text-neutral-900 leading-tight">
              Curious builder &amp; CSE student
            </h2>
            {location && (
              <p className="text-xs font-mono-meta text-neutral-500">{location}</p>
            )}
          </div>

          <div className="lg:col-span-8 space-y-5">
            <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
              I&rsquo;m a Computer Science Engineering student at{" "}
              <span className="font-semibold text-neutral-900">JIT Davanagere</span> with a
              genuine passion for coding and turning ideas into clean, practical software. I enjoy
              exploring full-stack web development, sharpening my problem-solving skills through
              Data Structures and Algorithms (DSA), and building real-world projects that solve
              meaningful problems while documenting every milestone along the way.
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1">
              {FOCUS_PILLS.map((item) => (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#e7e2d8] bg-[#faf8f5] px-3.5 py-1.5 text-xs font-medium text-neutral-800"
                >
                  <item.icon className="w-3.5 h-3.5 text-neutral-600" />
                  {item.label}
                </span>
              ))}
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
