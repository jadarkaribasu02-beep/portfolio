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
      className="scroll-mt-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-6"
      >
        {/* Header & Category Filter */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
              Technical Capabilities
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-[#172342] mt-1">
              Skills &amp; Technologies
            </h2>
          </div>

          {visibleCategories.length > 1 && (
            <LayoutGroup id="skills-category-filter">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId("all")}
                  className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium border transition ${
                    selectedCategoryId === "all"
                      ? "text-white border-transparent"
                      : "bg-white/65 backdrop-blur-md text-[#2b3f66] border-white/85 hover:border-amber-300/90"
                  }`}
                >
                  {selectedCategoryId === "all" && (
                    <motion.span
                      layoutId="skills-active-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#2b62cb] via-[#5168e0] to-[#9b5fb2] shadow-[0_6px_16px_-6px_rgba(47,93,184,0.45)]"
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
                      className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium border transition ${
                        active
                          ? "text-white border-transparent"
                          : "bg-white/65 backdrop-blur-md text-[#2b3f66] border-white/85 hover:border-amber-300/90"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="skills-active-pill"
                          transition={{ type: "spring", stiffness: 380, damping: 30 }}
                          className="absolute inset-0 rounded-full bg-gradient-to-r from-[#2b62cb] via-[#5168e0] to-[#9b5fb2] shadow-[0_6px_16px_-6px_rgba(47,93,184,0.45)]"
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
        </div>

        {/* Empty State */}
        {skills.length === 0 ? (
          <div className="fantasy-glass rounded-3xl border-dashed border-white/90 p-10 text-center">
            <Sparkles className="w-8 h-8 text-amber-500 mx-auto mb-3" />
            <p className="text-base font-semibold text-[#172342]">
              No skills published yet
            </p>
            <p className="text-xs sm:text-sm text-[#4f6084] mt-1">
              Add programming languages, frameworks, databases, and tools in Admin Studio → Skills &amp; Categories.
            </p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedCategoryId}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="space-y-8"
            >
              {displayedGroups.map(({ category, items }) => {
                const CatIcon = getSkillIcon(category.icon);
                return (
                  <div key={category.id} className="space-y-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-sky-100/90 via-white/80 to-purple-100/90 border border-white/90 text-[#2f5db8] shadow-2xs">
                          <CatIcon className="w-4 h-4" />
                        </span>
                        <div>
                          <h3 className="text-base font-semibold text-[#172342]">
                            {category.name}
                          </h3>
                          {category.description && (
                            <p className="text-xs text-[#55668c]">{category.description}</p>
                          )}
                        </div>
                      </div>
                      <span className="text-xs font-mono-meta text-[#5b6d92]">
                        {items.length}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                      <AnimatePresence mode="popLayout">
                        {items.map((skill, idx) => {
                          const SkillIcon = getSkillIcon(skill.icon);
                          return (
                            <motion.div
                              layout="position"
                              key={skill.id}
                              initial={prefersReducedMotion ? false : { opacity: 0, y: 14, scale: 0.97 }}
                              whileInView={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: -6 }}
                              viewport={{ once: true, amount: 0.08 }}
                              transition={{
                                duration: prefersReducedMotion ? 0 : 0.36,
                                delay: prefersReducedMotion ? 0 : Math.min((idx % 4) * 0.055, 0.24),
                                ease: [0.22, 1, 0.36, 1],
                              }}
                              className="group fantasy-card rounded-2xl p-4 hover:-translate-y-1"
                            >
                              <div className="flex items-start justify-between gap-2.5">
                                <div className="flex items-center gap-3 min-w-0">
                                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-100/80 via-white/85 to-pink-100/75 border border-white/90 text-[#2f5db8] group-hover:from-amber-100/85 group-hover:to-pink-100/80 group-hover:scale-105 transition-all duration-200">
                                    <SkillIcon className="w-4 h-4" />
                                  </span>
                                  <div className="min-w-0">
                                    <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#172342] max-w-full">
                                      <span className="truncate">{skill.name}</span>
                                      {skill.is_featured && (
                                        <Sparkles
                                          aria-label="Featured skill"
                                          className="w-3 h-3 text-amber-500 shrink-0"
                                        />
                                      )}
                                    </p>
                                    {skill.description && (
                                      <p className="text-xs text-[#4f6084] line-clamp-1 mt-0.5">
                                        {skill.description}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {skill.proficiency_level && (
                                  <span className="shrink-0 rounded-full border border-amber-200/85 bg-amber-50/80 px-2.5 py-0.5 text-[10px] font-medium text-amber-900">
                                    {skill.proficiency_level}
                                  </span>
                                )}
                              </div>
                            </motion.div>
                          );
                        })}
                      </AnimatePresence>
                    </div>
                  </div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        )}
      </motion.div>
    </section>
  );
}
