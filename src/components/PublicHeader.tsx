"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import {
  Award,
  ChevronDown,
  Code2,
  FolderKanban,
  Heart,
  Images,
  Lock,
  Menu,
  Moon,
  Sparkles,
  Sun,
  User,
  Wrench,
  X,
} from "lucide-react";
import { scrollToSectionElement } from "@/components/SmoothScrollProvider";
import { usePortfolioTheme } from "@/components/ThemeProvider";

interface NavDropdownItem {
  href: string;
  label: string;
  sectionId: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavItem {
  href: string;
  label: string;
  sectionId: string | null;
  icon: React.ComponentType<{ className?: string }>;
  dropdown?: NavDropdownItem[];
}

const ABOUT_DROPDOWN: NavDropdownItem[] = [
  {
    href: "/#about",
    label: "About Me",
    sectionId: "about",
    description: "Background, education & focus",
    icon: User,
  },
  {
    href: "/#gallery",
    label: "Gallery",
    sectionId: "gallery",
    description: "Curated photos & videos",
    icon: Images,
  },
];

const NAV_LINKS: NavItem[] = [
  { href: "/", label: "Overview", sectionId: "overview", icon: Sparkles },
  {
    href: "/#about",
    label: "About",
    sectionId: "about",
    icon: User,
    dropdown: ABOUT_DROPDOWN,
  },
  { href: "/#skills", label: "Skills", sectionId: "skills", icon: Wrench },
  { href: "/projects", label: "Projects", sectionId: "projects", icon: FolderKanban },
  { href: "/#things-i-love", label: "Interests", sectionId: "things-i-love", icon: Heart },
  { href: "/#grind", label: "Grind", sectionId: "grind", icon: Code2 },
  { href: "/#certificates", label: "Certificates", sectionId: "certificates", icon: Award },
];

export function PublicHeader({
  ownerName,
  avatarUrl,
}: {
  ownerName: string;
  avatarUrl: string | null;
}) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const { theme, mounted, toggleTheme } = usePortfolioTheme();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileAboutOpen, setMobileAboutOpen] = useState(false);
  const [aboutDropdownOpen, setAboutDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>("overview");
  const [imgFailed, setImgFailed] = useState(false);

  const aboutDropdownRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 24);
  });

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        aboutDropdownRef.current &&
        !aboutDropdownRef.current.contains(e.target as Node)
      ) {
        setAboutDropdownOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAboutDropdownOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (pathname !== "/") return;

    const sectionIds = [
      "overview",
      "about",
      "skills",
      "projects",
      "things-i-love",
      "grind",
      "gallery",
      "certificates",
    ];
    let lockUntil = 0;

    const onAnchorNavigate = () => {
      lockUntil = Date.now() + 900;
    };
    window.addEventListener("portfolio:nav-scroll", onAnchorNavigate);

    const updateActiveFromScroll = () => {
      if (Date.now() < lockUntil) return;

      const scrollPos = window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      const winHeight = window.innerHeight;

      const available = sectionIds
        .map((id) => ({ id, el: document.getElementById(id) }))
        .filter((entry): entry is { id: string; el: HTMLElement } => Boolean(entry.el));

      if (available.length === 0) return;

      if (scrollPos + winHeight >= docHeight - 40) {
        setActiveSection(available[available.length - 1].id);
        return;
      }

      const offset = 160;
      let current = available[0].id;
      for (const item of available) {
        const rect = item.el.getBoundingClientRect();
        if (rect.top <= offset) {
          current = item.id;
        }
      }
      setActiveSection(current);
    };

    updateActiveFromScroll();
    window.addEventListener("scroll", updateActiveFromScroll, { passive: true });
    return () => {
      window.removeEventListener("portfolio:nav-scroll", onAnchorNavigate);
      window.removeEventListener("scroll", updateActiveFromScroll);
    };
  }, [pathname]);

  function isNavItemActive(item: NavItem): boolean {
    if (pathname === "/") {
      if (item.dropdown) {
        return item.dropdown.some((sub) => sub.sectionId === activeSection);
      }
      if (item.sectionId) {
        return activeSection === item.sectionId;
      }
      return false;
    }
    if (item.dropdown) return pathname.startsWith("/gallery");
    if (item.sectionId === "certificates") return pathname.startsWith("/achievements");
    if (item.href.startsWith("/#")) return false;
    return item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
  }

  function scrollOrNavigate(
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
    sectionId: string | null,
    closeMenus = false
  ) {
    if (closeMenus) {
      setMobileOpen(false);
      setAboutDropdownOpen(false);
      setMobileAboutOpen(false);
    }

    if (pathname === "/" && sectionId) {
      const target = document.getElementById(sectionId);
      if (target) {
        e.preventDefault();
        setActiveSection(sectionId);
        window.dispatchEvent(new CustomEvent("portfolio:nav-scroll"));
        scrollToSectionElement(target);
        const nextUrl = sectionId === "overview" ? "/" : `/#${sectionId}`;
        window.history.replaceState(null, "", nextUrl);
      }
    } else if (href === "/#gallery" && pathname !== "/") {
      setAboutDropdownOpen(false);
      setMobileOpen(false);
    }
  }

  const openDropdown = () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    setAboutDropdownOpen(true);
  };

  const scheduleCloseDropdown = () => {
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setAboutDropdownOpen(false);
    }, 160);
  };

  const displaySrc = !imgFailed && avatarUrl ? avatarUrl : "/images/favicon-portrait.png";
  const nextModeLabel = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";

  return (
    <motion.header
      initial={prefersReducedMotion ? false : { opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="fixed top-3 inset-x-0 z-40 px-3 sm:px-5 pointer-events-none"
    >
      <div
        className="pointer-events-auto mx-auto max-w-6xl rounded-full border backdrop-blur-xl"
        style={{
          backgroundColor: scrolled ? "var(--ed-nav-bg-scrolled)" : "var(--ed-nav-bg)",
          borderColor: scrolled ? "var(--ed-border-strong)" : "var(--ed-border)",
          boxShadow: scrolled ? "var(--ed-shadow-nav-scrolled)" : "var(--ed-shadow-nav)",
        }}
      >
        <div className="flex items-center justify-between px-3 sm:px-4 h-12">
          {/* Dynamic Portrait Logo + Name */}
          <Link
            href="/"
            onClick={(e) => scrollOrNavigate(e, "/", "overview")}
            className="flex items-center gap-2.5 group shrink-0"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={displaySrc}
              alt={ownerName}
              onError={() => setImgFailed(true)}
              className="h-7 w-7 rounded-full object-cover object-top ring-1 ring-[var(--ed-border-strong)] bg-[var(--ed-media-bg)] transition-transform duration-300 group-hover:scale-105"
            />
            <span className="font-script-name text-xl text-[var(--ed-ink)] whitespace-nowrap leading-none pt-0.5 transition-colors duration-300">
              {ownerName}
            </span>
          </Link>

          {/* Desktop Animated Glass Navigation */}
          <LayoutGroup id="public-desktop-nav">
            <nav
              aria-label="Primary"
              className="hidden md:flex items-center gap-0.5"
              onMouseLeave={() => setHoveredHref(null)}
            >
              {NAV_LINKS.map((item) => {
                const active = isNavItemActive(item);
                const hovered = hoveredHref === item.href;

                if (item.dropdown) {
                  return (
                    <div
                      key={item.href}
                      ref={aboutDropdownRef}
                      className="relative"
                      onMouseEnter={() => {
                        setHoveredHref(item.href);
                        openDropdown();
                      }}
                      onMouseLeave={scheduleCloseDropdown}
                    >
                      <button
                        type="button"
                        aria-expanded={aboutDropdownOpen}
                        aria-haspopup="menu"
                        onClick={() => setAboutDropdownOpen((open) => !open)}
                        className={`relative inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium cursor-pointer transition-colors duration-200 ${
                          active
                            ? "text-[var(--ed-chip-active-ink)]"
                            : "text-[var(--ed-ink-2)] hover:text-[var(--ed-ink)]"
                        }`}
                      >
                        {hovered && !active && (
                          <motion.span
                            layoutId="nav-hover-pill"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-full bg-[var(--ed-surface-tint-hover)]"
                          />
                        )}
                        {active && (
                          <motion.span
                            layoutId="nav-active-pill"
                            transition={{ type: "spring", stiffness: 380, damping: 30 }}
                            className="absolute inset-0 rounded-full bg-[var(--ed-chip-active-bg)] shadow-xs"
                          />
                        )}
                        {active && (
                          <motion.span
                            layoutId="nav-active-underline"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute bottom-[2px] left-3 right-3 h-[1.5px] rounded-full bg-[var(--ed-accent)]"
                          />
                        )}
                        <item.icon className="relative z-10 w-3.5 h-3.5 hidden lg:inline-block" />
                        <span className="relative z-10">{item.label}</span>
                        <ChevronDown
                          className={`relative z-10 w-3 h-3 transition-transform duration-200 ${
                            aboutDropdownOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>

                      {/* Smooth Theme-Aware Glassmorphism Dropdown */}
                      <AnimatePresence>
                        {aboutDropdownOpen && (
                          <motion.div
                            role="menu"
                            initial={{ opacity: 0, y: 8, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 6, scale: 0.96 }}
                            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                            className="absolute left-1/2 -translate-x-1/2 top-full pt-2.5 w-60 z-50"
                          >
                            <div
                              className="rounded-2xl border border-[var(--ed-border-strong)] backdrop-blur-xl p-1.5 space-y-0.5"
                              style={{
                                backgroundColor: "var(--ed-dropdown-bg)",
                                boxShadow: "var(--ed-shadow-nav-scrolled)",
                              }}
                            >
                              {item.dropdown.map((sub) => {
                                const subActive =
                                  (pathname === "/" && activeSection === sub.sectionId) ||
                                  (sub.sectionId === "gallery" && pathname.startsWith("/gallery"));
                                return (
                                  <Link
                                    key={sub.href}
                                    role="menuitem"
                                    href={sub.href}
                                    onClick={(e) =>
                                      scrollOrNavigate(e, sub.href, sub.sectionId, true)
                                    }
                                    className={`group flex items-start gap-2.5 rounded-xl px-3 py-2.5 transition-all duration-150 ${
                                      subActive
                                        ? "bg-[var(--ed-surface-tint-hover)] text-[var(--ed-ink)]"
                                        : "text-[var(--ed-ink-2)] hover:bg-[var(--ed-surface-tint)] hover:text-[var(--ed-ink)]"
                                    }`}
                                  >
                                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--ed-accent-soft)] border border-[var(--ed-accent-border)] text-[var(--ed-accent)] group-hover:scale-105 transition-transform">
                                      <sub.icon className="w-3.5 h-3.5" />
                                    </span>
                                    <span className="min-w-0">
                                      <span className="block text-xs font-semibold leading-snug text-[var(--ed-ink)]">
                                        {sub.label}
                                      </span>
                                      <span className="block text-[11px] text-[var(--ed-ink-3)] leading-tight mt-0.5">
                                        {sub.description}
                                      </span>
                                    </span>
                                  </Link>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={(e) => scrollOrNavigate(e, item.href, item.sectionId)}
                    onMouseEnter={() => setHoveredHref(item.href)}
                    className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors duration-200 ${
                      active
                        ? "text-[var(--ed-chip-active-ink)]"
                        : "text-[var(--ed-ink-2)] hover:text-[var(--ed-ink)]"
                    }`}
                  >
                    {hovered && !active && (
                      <motion.span
                        layoutId="nav-hover-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-[var(--ed-surface-tint-hover)]"
                      />
                    )}
                    {active && (
                      <motion.span
                        layoutId="nav-active-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-[var(--ed-chip-active-bg)] shadow-xs"
                      />
                    )}
                    {active && (
                      <motion.span
                        layoutId="nav-active-underline"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute bottom-[2px] left-3 right-3 h-[1.5px] rounded-full bg-[var(--ed-accent)]"
                      />
                    )}
                    <item.icon className="relative z-10 w-3.5 h-3.5 hidden lg:inline-block" />
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </LayoutGroup>

          {/* Theme Toggle + Admin Pill + Mobile Toggle */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={mounted ? nextModeLabel : "Toggle color theme"}
              title={mounted ? nextModeLabel : "Toggle color theme"}
              className="relative flex h-8 w-8 items-center justify-center rounded-full border border-[var(--ed-border-strong)] bg-[var(--ed-surface-tint)] text-[var(--ed-ink)] hover:border-[var(--ed-accent-border)] hover:bg-[var(--ed-accent-soft)] transition-all duration-200 cursor-pointer overflow-hidden"
            >
              <AnimatePresence mode="wait" initial={false}>
                {mounted ? (
                  theme === "dark" ? (
                    <motion.span
                      key="sun"
                      initial={prefersReducedMotion ? false : { rotate: -60, scale: 0.6, opacity: 0 }}
                      animate={{ rotate: 0, scale: 1, opacity: 1 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { rotate: 60, scale: 0.6, opacity: 0 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                      className="flex items-center justify-center text-[#ffd447]"
                    >
                      <Sun className="w-3.5 h-3.5" />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="moon"
                      initial={prefersReducedMotion ? false : { rotate: 60, scale: 0.6, opacity: 0 }}
                      animate={{ rotate: 0, scale: 1, opacity: 1 }}
                      exit={prefersReducedMotion ? { opacity: 0 } : { rotate: -60, scale: 0.6, opacity: 0 }}
                      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
                      className="flex items-center justify-center text-[var(--ed-ink)]"
                    >
                      <Moon className="w-3.5 h-3.5" />
                    </motion.span>
                  )
                ) : (
                  <span className="h-3.5 w-3.5 rounded-full bg-[var(--ed-border-strong)] opacity-40" />
                )}
              </AnimatePresence>
            </button>

            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--ed-border-strong)] bg-[var(--ed-surface-tint)] px-3 py-1 text-[11px] font-semibold text-[var(--ed-ink)] hover:border-[var(--ed-accent-border)] hover:bg-[var(--ed-accent-soft)] transition-all duration-200"
            >
              <Lock className="w-3 h-3 text-[var(--ed-accent)]" />
              Admin
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="md:hidden rounded-full border border-[var(--ed-border-strong)] bg-[var(--ed-surface-tint)] p-1.5 text-[var(--ed-ink)] hover:bg-[var(--ed-surface-tint-hover)] transition"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Smooth Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto md:hidden mx-auto max-w-6xl mt-2 rounded-2xl border border-[var(--ed-border-strong)] backdrop-blur-xl px-3 py-2.5 space-y-1 overflow-hidden"
            style={{
              backgroundColor: "var(--ed-dropdown-bg)",
              boxShadow: "var(--ed-shadow-nav-scrolled)",
            }}
          >
            {NAV_LINKS.map((item, idx) => {
              const active = isNavItemActive(item);

              if (item.dropdown) {
                return (
                  <motion.div
                    key={item.href}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.03, duration: 0.18 }}
                    className="space-y-1"
                  >
                    <button
                      type="button"
                      onClick={() => setMobileAboutOpen((o) => !o)}
                      aria-expanded={mobileAboutOpen}
                      className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${
                        active
                          ? "bg-[var(--ed-chip-active-bg)] text-[var(--ed-chip-active-ink)]"
                          : "text-[var(--ed-ink-2)] hover:bg-[var(--ed-surface-tint)] hover:text-[var(--ed-ink)]"
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <item.icon className="w-3.5 h-3.5" />
                        {item.label}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          mobileAboutOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {mobileAboutOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden pl-4 space-y-0.5"
                        >
                          {item.dropdown.map((sub) => (
                            <Link
                              key={sub.href}
                              href={sub.href}
                              onClick={(e) =>
                                scrollOrNavigate(e, sub.href, sub.sectionId, true)
                              }
                              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[var(--ed-ink-2)] hover:bg-[var(--ed-surface-tint)] hover:text-[var(--ed-ink)]"
                            >
                              <sub.icon className="w-3.5 h-3.5 text-[var(--ed-accent)]" />
                              {sub.label}
                            </Link>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              }

              return (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03, duration: 0.18 }}
                >
                  <Link
                    href={item.href}
                    onClick={(e) => scrollOrNavigate(e, item.href, item.sectionId, true)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${
                      active
                        ? "bg-[var(--ed-chip-active-bg)] text-[var(--ed-chip-active-ink)]"
                        : "text-[var(--ed-ink-2)] hover:bg-[var(--ed-surface-tint)] hover:text-[var(--ed-ink)]"
                    }`}
                  >
                    <item.icon className="w-3.5 h-3.5" />
                    {item.label}
                  </Link>
                </motion.div>
              );
            })}
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--ed-ink)] bg-[var(--ed-surface-tint)] border border-[var(--ed-border)] mt-1.5"
            >
              <Lock className="w-3.5 h-3.5 text-[var(--ed-accent)]" />
              Admin Studio
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
