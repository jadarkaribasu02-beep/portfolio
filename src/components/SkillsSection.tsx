"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { getSkillIcon } from "@/lib/icon-registry";
import type { SkillCategory, SkillItem } from "@/types/cms";

interface SkillsSectionProps {
  categories: SkillCategory[];
  skills: SkillItem[];
}

export function SkillsSection({ categories, skills }: SkillsSectionProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const prefersReducedMotion = useReducedMotion();

  const visibleCategories = useMemo(() => {
    const groups: Array<{ category: SkillCategory; items: SkillItem[] }> = [];

    for (const cat of categories) {
      const catSkills = skills.filter((s) => s.category_id === cat.id);
      if (catSkills.length > 0) {
        groups.push({ category: cat, items: catSkills });
      }
    }

    const uncategorized = skills.filter(
      (s) => !s.category_id || !categories.some((c) => c.id === s.category_id)
    );
    if (uncategorized.length > 0) {
      groups.push({
        category: {
          id: "uncategorized",
          name: "Other Technologies",
          slug: "other",
          description: "",
          icon: "sparkles",
          sort_order: 999,
          is_published: true,
          created_at: "",
          updated_at: "",
        },
        items: uncategorized,
      });
    }

    return groups;
  }, [categories, skills]);

  const displayedGroups = useMemo(() => {
    if (selectedCategoryId === "all") return visibleCategories;
    return visibleCategories.filter((g) => g.category.id === selectedCategoryId);
  }, [visibleCategories, selectedCategoryId]);

  return (
    <section
      id="skills"
      className="scroll-mt-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col md:flex-row md:items-end justify-between gap-4"
      >
        <div className="space-y-1">
          <span className="text-[11px] font-mono-meta uppercase tracking-[0.2em] editorial-kicker">
            Technical Capabilities
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-[var(--ed-ink)]">
            Skills &amp; Technologies
          </h2>
          <p className="font-serif-editorial italic text-lg sm:text-xl text-[var(--ed-ink-2)]">
            Languages, frameworks, and tools I build with.
          </p>
        </div>

        {visibleCategories.length > 1 && (
          <LayoutGroup id="skills-category-filter">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategoryId("all")}
                className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium border transition cursor-pointer ${
                  selectedCategoryId === "all"
                    ? "text-[var(--ed-chip-active-ink)] border-transparent"
                    : "bg-[var(--ed-surface-tint)] text-[var(--ed-ink-2)] border-[var(--ed-border-strong)] hover:border-[var(--ed-accent-border)] hover:text-[var(--ed-ink)]"
                }`}
              >
                {selectedCategoryId === "all" && (
                  <motion.span
                    layoutId="skills-active-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-[var(--ed-chip-active-bg)]"
                  />
                )}
                <span className="relative z-10">All ({skills.length})</span>
              </button>

              {visibleCategories.map(({ category, items }) => {
                const active = selectedCategoryId === category.id;
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(category.id)}
                    className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium border transition cursor-pointer ${
                      active
                        ? "text-[var(--ed-chip-active-ink)] border-transparent"
                        : "bg-[var(--ed-surface-tint)] text-[var(--ed-ink-2)] border-[var(--ed-border-strong)] hover:border-[var(--ed-accent-border)] hover:text-[var(--ed-ink)]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="skills-active-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-[var(--ed-chip-active-bg)]"
                      />
                    )}
                    <span className="relative z-10">
                      {category.name} ({items.length})
                    </span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        )}
      </motion.div>

      {skills.length === 0 ? (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.14 }}
          className="editorial-surface rounded-3xl border-dashed p-10 text-center"
        >
          <Sparkles className="w-7 h-7 text-[var(--ed-gold)] mx-auto mb-3" />
          <p className="text-base font-semibold text-[var(--ed-ink)]">
            No skills published yet
          </p>
          <p className="text-xs sm:text-sm text-[var(--ed-ink-3)] mt-1">
            Add programming languages, frameworks, databases, and tools in Admin Studio → Skills &amp; Categories.
          </p>
        </motion.div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={selectedCategoryId}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className="space-y-9"
          >
            {displayedGroups.map(({ category, items }) => {
              const CatIcon = getSkillIcon(category.icon);
              return (
                <div key={category.id} className="space-y-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--ed-accent-soft)] border border-[var(--ed-accent-border)] text-[var(--ed-accent)]">
                        <CatIcon className="w-4 h-4" />
                      </span>
                      <div>
                        <h3 className="text-base font-semibold text-[var(--ed-ink)]">
                          {category.name}
                        </h3>
                        {category.description && (
                          <p className="text-xs text-[var(--ed-ink-3)]">{category.description}</p>
                        )}
                      </div>
                    </div>
                    <span className="text-xs font-mono-meta text-[var(--ed-ink-3)]">
                      {items.length}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {items.map((skill, idx) => {
                      const SkillIcon = getSkillIcon(skill.icon);
                      return (
                        <motion.div
                          key={skill.id}
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.96 }}
                          whileInView={{ opacity: 1, y: 0, scale: 1 }}
                          viewport={{ once: true, amount: 0.08 }}
                          transition={{
                            duration: prefersReducedMotion ? 0 : 0.42,
                            delay: prefersReducedMotion ? 0 : Math.min((idx % 4) * 0.07, 0.28),
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="group editorial-card rounded-2xl p-4 hover:-translate-y-1"
                        >
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--ed-surface-tint)] border border-[var(--ed-border)] text-[var(--ed-accent)] group-hover:bg-[var(--ed-accent-soft)] group-hover:border-[var(--ed-accent-border)] group-hover:scale-105 transition-all duration-200">
                                <SkillIcon className="w-4 h-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ed-ink)] max-w-full">
                                  <span className="truncate">{skill.name}</span>
                                  {skill.is_featured && (
                                    <Sparkles
                                      aria-label="Featured skill"
                                      className="w-3 h-3 text-[var(--ed-gold)] shrink-0"
                                    />
                                  )}
                                </p>
                                {skill.description && (
                                  <p className="text-xs text-[var(--ed-ink-3)] line-clamp-1 mt-0.5">
                                    {skill.description}
                                  </p>
                                )}
                              </div>
                            </div>

                            {skill.proficiency_level && (
                              <span className="shrink-0 rounded-full border border-[var(--ed-accent-border)] bg-[var(--ed-accent-soft)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--ed-accent-bright)]">
                                {skill.proficiency_level}
                              </span>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </motion.div>
        </AnimatePresence>
      )}
    </section>
  );
}
