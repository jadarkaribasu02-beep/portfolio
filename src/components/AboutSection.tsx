"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  BookOpen,
  Compass,
  ExternalLink,
  GraduationCap,
  Heart,
  MapPin,
  Sparkles,
  Target,
} from "lucide-react";
import type { AboutProfile, EducationEntry, LearningItem, LearningStatus } from "@/types/cms";

interface AboutSectionProps {
  about: AboutProfile | null;
  education: EducationEntry[];
  learningItems: LearningItem[];
  location?: string;
}

const LEARNING_BADGE_MAP: Record<LearningStatus, string> = {
  exploring: "Exploring",
  active: "Active",
  building: "Building",
  completed: "Completed",
};

export function AboutSection({
  about,
  education,
  learningItems,
  location,
}: AboutSectionProps) {
  const hasAboutContent = Boolean(
    about &&
      (about.personal_intro ||
        about.career_goals ||
        about.current_focus ||
        about.interests.length > 0)
  );
  const hasAnyData = hasAboutContent || education.length > 0 || learningItems.length > 0;
  const prefersReducedMotion = useReducedMotion();

  return (
    <section
      id="about"
      className="scroll-mt-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-6"
      >
        {/* Section Title */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
              Background &amp; Direction
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-[#172342] mt-1">
              About Me
            </h2>
          </div>
          {location && (
            <span className="inline-flex items-center gap-1.5 text-xs font-mono-meta text-[#4f6084]">
              <MapPin className="w-3.5 h-3.5 text-[#3b6fd8]" />
              {location}
            </span>
          )}
        </div>

        {!hasAnyData ? (
          <div className="fantasy-glass rounded-3xl border-dashed border-white/90 p-10 text-center">
            <p className="text-base font-semibold text-[#172342]">
              About Me details are being updated
            </p>
            <p className="text-xs sm:text-sm text-[#4f6084] mt-1">
              Add your personal introduction, education, interests, career goals, and current focus in Admin Studio.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Personal Introduction, Interests, Career Goals */}
            <motion.div
              layout="position"
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7 fantasy-glass rounded-3xl p-6 sm:p-8 space-y-6"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${about?.headline ?? ""}-${about?.personal_intro ?? ""}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-4"
                >
                  {about?.headline && (
                    <h3 className="text-lg sm:text-xl font-semibold text-[#172342]">
                      {about.headline}
                    </h3>
                  )}

                  {about?.personal_intro && (
                    <p className="text-sm sm:text-base text-[#36486e] leading-relaxed whitespace-pre-line">
                      {about.personal_intro}
                    </p>
                  )}
                </motion.div>
              </AnimatePresence>

              {about?.career_goals && (
                <motion.div
                  layout="position"
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className="fantasy-glass-soft rounded-2xl p-4 sm:p-5 space-y-1.5"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2f5db8]">
                    <Target className="w-3.5 h-3.5 text-[#d97706]" />
                    Career Goals
                  </div>
                  <p className="text-sm text-[#36486e] leading-relaxed">
                    {about.career_goals}
                  </p>
                </motion.div>
              )}

              {about && about.interests.length > 0 && (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#55668c]">
                    <Heart className="w-3.5 h-3.5 text-[#db6ba3]" />
                    Interests
                  </div>
                  <motion.div layout className="flex flex-wrap gap-2">
                    <AnimatePresence mode="popLayout">
                      {about.interests.map((interest, idx) => (
                        <motion.span
                          layout="position"
                          key={interest}
                          initial={{ opacity: 0, y: 8, scale: 0.96 }}
                          whileInView={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.92 }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{
                            duration: 0.3,
                            delay: Math.min(idx * 0.04, 0.24),
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="rounded-full border border-white/85 bg-white/65 px-3.5 py-1.5 text-xs font-medium text-[#24365b] hover:border-amber-300/90 hover:bg-amber-50/70 transition-colors"
                        >
                          {interest}
                        </motion.span>
                      ))}
                    </AnimatePresence>
                  </motion.div>
                </div>
              )}
            </motion.div>

            {/* Right Column: Education + Current Focus & Learning */}
            <motion.div
              layout="position"
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5 space-y-6"
            >
              {/* Education Card */}
              <div className="fantasy-glass rounded-3xl p-6 space-y-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-200/90">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2f5db8]">
                  <GraduationCap className="w-4 h-4 text-[#7c5cc4]" />
                  Education
                </div>

                {education.length === 0 ? (
                  <p className="text-xs text-[#55668c]">
                    No education entries published yet.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {education.map((edu, index) => (
                      <div
                        key={edu.id}
                        className={index > 0 ? "pt-4 border-t border-white/75" : ""}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h4 className="text-sm sm:text-base font-semibold text-[#172342]">
                              {edu.institution}
                            </h4>
                            <p className="text-xs sm:text-sm font-medium text-[#2f5db8] mt-0.5">
                              {edu.degree}
                              {edu.field_of_study ? ` · ${edu.field_of_study}` : ""}
                            </p>
                          </div>
                          {edu.is_current && (
                            <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-amber-100/85 border border-amber-300/80 px-2.5 py-0.5 text-[10px] font-semibold text-amber-900">
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"
                              />
                              Current
                            </span>
                          )}
                        </div>

                        {(edu.start_year || edu.end_year || edu.grade) && (
                          <p className="mt-1.5 text-[11px] font-mono-meta text-[#55668c]">
                            {edu.start_year || ""}
                            {edu.start_year && (edu.end_year || edu.is_current) ? " — " : ""}
                            {edu.end_year || (edu.is_current ? "Present" : "")}
                            {edu.grade ? ` · ${edu.grade}` : ""}
                          </p>
                        )}

                        {edu.description && (
                          <p className="mt-2 text-xs text-[#43557a] leading-relaxed">
                            {edu.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Current Focus & Active Learning Card */}
              <div className="fantasy-glass rounded-3xl p-6 space-y-4 transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-200/90">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2f5db8]">
                    <Compass className="w-4 h-4 text-[#db6ba3]" />
                    Current Focus
                  </div>
                  {learningItems.length > 0 && (
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  )}
                </div>

                {about?.current_focus && (
                  <p className="text-sm text-[#36486e] leading-relaxed">
                    {about.current_focus}
                  </p>
                )}

                {learningItems.length > 0 ? (
                  <div className="space-y-2.5 pt-1">
                    <AnimatePresence mode="popLayout">
                      {learningItems.map((item, idx) => (
                        <motion.div
                          layout="position"
                          key={item.id}
                          initial={{ opacity: 0, y: 10 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{
                            duration: 0.32,
                            delay: Math.min(idx * 0.05, 0.25),
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="fantasy-glass-soft rounded-2xl px-3.5 py-2.5 space-y-1 transition-colors hover:border-amber-300/80"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#172342]">
                              <BookOpen className="w-3.5 h-3.5 text-[#3b6fd8] shrink-0" />
                              {item.title}
                            </span>
                            <span className="shrink-0 rounded-full bg-sky-100/80 border border-sky-200/85 px-2 py-0.5 text-[10px] font-medium text-[#224794]">
                              {LEARNING_BADGE_MAP[item.status]}
                            </span>
                          </div>
                          {item.description && (
                            <p className="text-xs text-[#43557a] leading-relaxed">
                              {item.description}
                            </p>
                          )}
                          {item.resource_url && (
                            <a
                              href={item.resource_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2b62cb] hover:underline pt-0.5"
                            >
                              Resource <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                ) : !about?.current_focus ? (
                  <p className="text-xs text-[#55668c]">
                    Current learning topics will appear here once added in Admin Studio.
                  </p>
                ) : null}
              </div>
            </motion.div>
          </div>
        )}
      </motion.div>
    </section>
  );
}
