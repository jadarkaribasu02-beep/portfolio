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
      className="scroll-mt-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-3"
      >
        <div className="space-y-1">
          <span className="text-[11px] font-mono-meta uppercase tracking-[0.2em] editorial-kicker">
            Background &amp; Direction
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-[var(--ed-ink)]">
            About Me
          </h2>
          <p className="font-serif-editorial italic text-lg sm:text-xl text-[var(--ed-ink-2)]">
            Who I am, what I study, and where I&rsquo;m headed.
          </p>
        </div>
        {location && (
          <span className="inline-flex items-center gap-1.5 text-xs font-mono-meta text-[var(--ed-ink-3)]">
            <MapPin className="w-3.5 h-3.5 text-[var(--ed-accent)]" />
            {location}
          </span>
        )}
      </motion.div>

      {!hasAnyData ? (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.14 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="editorial-surface rounded-3xl border-dashed p-10 text-center"
        >
          <p className="text-base font-semibold text-[var(--ed-ink)]">
            About Me details are being updated
          </p>
          <p className="text-xs sm:text-sm text-[var(--ed-ink-3)] mt-1">
            Add your personal introduction, education, interests, career goals, and current focus in Admin Studio.
          </p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 22, scale: 0.985 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.14 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.62, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 editorial-surface rounded-3xl p-6 sm:p-8 space-y-6 hover:border-[var(--ed-accent-border)]"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={`${about?.headline ?? ""}-${about?.personal_intro ?? ""}`}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                {about?.headline && (
                  <h3 className="font-serif-editorial italic text-2xl sm:text-[1.75rem] font-medium text-[var(--ed-ink)] leading-snug">
                    {about.headline}
                  </h3>
                )}

                {about?.personal_intro && (
                  <p className="text-sm sm:text-base text-[var(--ed-ink-2)] leading-relaxed whitespace-pre-line">
                    {about.personal_intro}
                  </p>
                )}
              </motion.div>
            </AnimatePresence>

            {about?.career_goals && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.14 }}
                transition={{ duration: prefersReducedMotion ? 0 : 0.5, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="editorial-surface-soft rounded-2xl p-4 sm:p-5 space-y-1.5 hover:border-[var(--ed-accent-border)]"
              >
                <div className="flex items-center gap-2 text-[11px] font-mono-meta uppercase tracking-[0.16em] text-[var(--ed-accent)]">
                  <Target className="w-3.5 h-3.5 text-[var(--ed-gold)]" />
                  Career Goals
                </div>
                <p className="text-sm text-[var(--ed-ink-2)] leading-relaxed">
                  {about.career_goals}
                </p>
              </motion.div>
            )}

            {about && about.interests.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <div className="flex items-center gap-2 text-[11px] font-mono-meta uppercase tracking-[0.16em] text-[var(--ed-ink-3)]">
                  <Heart className="w-3.5 h-3.5 text-[var(--ed-accent)]" />
                  Interests
                </div>
                <div className="flex flex-wrap gap-2">
                  {about.interests.map((interest, idx) => (
                    <motion.span
                      key={interest}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 10, scale: 0.95 }}
                      whileInView={{ opacity: 1, y: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.12 }}
                      transition={{
                        duration: prefersReducedMotion ? 0 : 0.35,
                        delay: prefersReducedMotion ? 0 : Math.min(0.16 + idx * 0.05, 0.4),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="rounded-full border border-[var(--ed-border-strong)] bg-[var(--ed-surface-tint)] px-3.5 py-1.5 text-xs font-medium text-[var(--ed-ink)] hover:border-[var(--ed-accent-border)] hover:bg-[var(--ed-accent-soft)] transition-colors"
                    >
                      {interest}
                    </motion.span>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          <div className="lg:col-span-5 space-y-6">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 22, scale: 0.985 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.14 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.58, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
              className="editorial-surface rounded-3xl p-6 space-y-4 hover:-translate-y-0.5 hover:border-[var(--ed-accent-border)]"
            >
              <div className="flex items-center gap-2 text-[11px] font-mono-meta uppercase tracking-[0.16em] text-[var(--ed-accent)]">
                <GraduationCap className="w-4 h-4" />
                Education
              </div>

              {education.length === 0 ? (
                <p className="text-xs text-[var(--ed-ink-3)]">
                  No education entries published yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {education.map((edu, index) => (
                    <div
                      key={edu.id}
                      className={index > 0 ? "pt-4 border-t border-[var(--ed-border-soft)]" : ""}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm sm:text-base font-semibold text-[var(--ed-ink)]">
                            {edu.institution}
                          </h4>
                          <p className="text-xs sm:text-sm font-medium text-[var(--ed-accent)] mt-0.5">
                            {edu.degree}
                            {edu.field_of_study ? ` · ${edu.field_of_study}` : ""}
                          </p>
                        </div>
                        {edu.is_current && (
                          <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[var(--ed-accent-soft)] border border-[var(--ed-accent-border)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--ed-accent-bright)]">
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-[var(--ed-accent)] animate-pulse"
                            />
                            Current
                          </span>
                        )}
                      </div>

                      {(edu.start_year || edu.end_year || edu.grade) && (
                        <p className="mt-1.5 text-[11px] font-mono-meta text-[var(--ed-ink-3)]">
                          {edu.start_year || ""}
                          {edu.start_year && (edu.end_year || edu.is_current) ? " — " : ""}
                          {edu.end_year || (edu.is_current ? "Present" : "")}
                          {edu.grade ? ` · ${edu.grade}` : ""}
                        </p>
                      )}

                      {edu.description && (
                        <p className="mt-2 text-xs text-[var(--ed-ink-2)] leading-relaxed">
                          {edu.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </motion.div>

            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 22, scale: 0.985 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.14 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.58, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="editorial-surface rounded-3xl p-6 space-y-4 hover:-translate-y-0.5 hover:border-[var(--ed-accent-border)]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] font-mono-meta uppercase tracking-[0.16em] text-[var(--ed-accent)]">
                  <Compass className="w-4 h-4" />
                  Current Focus
                </div>
                {learningItems.length > 0 && (
                  <Sparkles className="w-3.5 h-3.5 text-[var(--ed-gold)]" />
                )}
              </div>

              {about?.current_focus && (
                <p className="text-sm text-[var(--ed-ink-2)] leading-relaxed">
                  {about.current_focus}
                </p>
              )}

              {learningItems.length > 0 ? (
                <div className="space-y-2.5 pt-1">
                  {learningItems.map((item, idx) => (
                    <motion.div
                      key={item.id}
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.12 }}
                      transition={{
                        duration: prefersReducedMotion ? 0 : 0.36,
                        delay: prefersReducedMotion ? 0 : Math.min(idx * 0.06, 0.24),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="editorial-surface-soft rounded-2xl px-3.5 py-2.5 space-y-1 hover:border-[var(--ed-accent-border)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ed-ink)]">
                          <BookOpen className="w-3.5 h-3.5 text-[var(--ed-accent)] shrink-0" />
                          {item.title}
                        </span>
                        <span className="shrink-0 rounded-full bg-[var(--ed-surface-tint)] border border-[var(--ed-border)] px-2 py-0.5 text-[10px] font-medium text-[var(--ed-ink-2)]">
                          {LEARNING_BADGE_MAP[item.status]}
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-xs text-[var(--ed-ink-2)] leading-relaxed">
                          {item.description}
                        </p>
                      )}
                      {item.resource_url && (
                        <a
                          href={item.resource_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ed-accent)] hover:underline pt-0.5"
                        >
                          Resource <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </motion.div>
                  ))}
                </div>
              ) : !about?.current_focus ? (
                <p className="text-xs text-[var(--ed-ink-3)]">
                  Current learning topics will appear here once added in Admin Studio.
                </p>
              ) : null}
            </motion.div>
          </div>
        </div>
      )}
    </section>
  );
}
