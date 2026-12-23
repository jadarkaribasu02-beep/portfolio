"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useMotionValueEvent,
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
  Sparkles,
  User,
  Wrench,
  X,
} from "lucide-react";
import { scrollToSectionElement } from "@/components/SmoothScrollProvider";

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
  const isHome = pathname === "/";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileAboutOpen, setMobileAboutOpen] = useState(false);
  const [aboutDropdownOpen, setAboutDropdownOpen] = useState(false);
  const [scrolledPastHero, setScrolledPastHero] = useState(!isHome);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>("overview");
  const [imgFailed, setImgFailed] = useState(false);

  const aboutDropdownRef = useRef<HTMLDivElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    if (!isHome) {
      setScrolledPastHero(true);
      return;
    }
    const threshold =
      typeof window !== "undefined" ? Math.max(460, window.innerHeight * 0.72) : 560;
    setScrolledPastHero(latest > threshold);
  });

  useEffect(() => {
    if (!isHome) {
      setScrolledPastHero(true);
    } else {
      const threshold = Math.max(460, window.innerHeight * 0.72);
      setScrolledPastHero(window.scrollY > threshold);
    }
  }, [isHome]);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  // Close desktop dropdown on outside click or Escape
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

  // Scroll-spy for Home Page sections so active pill tracks scroll smoothly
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
    if (item.dropdown) {
      return pathname.startsWith("/gallery");
    }
    if (item.sectionId === "certificates") {
      return pathname.startsWith("/achievements");
    }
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
      // Allow normal link navigation to /#gallery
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
  const overSky = isHome && !scrolledPastHero;

  return (
    <motion.header
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="fixed top-3 inset-x-0 z-40 px-3 sm:px-5 pointer-events-none"
    >
      <div
        className={`pointer-events-auto mx-auto max-w-6xl rounded-full border backdrop-blur-xl transition-[background-color,border-color,box-shadow] duration-200 ${
          overSky
            ? "border-white/45 bg-[linear-gradient(120deg,rgba(24,96,196,0.38)_0%,rgba(66,134,228,0.32)_55%,rgba(136,118,214,0.3)_100%)] shadow-[0_10px_30px_-10px_rgba(16,46,120,0.44),inset_0_1px_0_rgba(255,255,255,0.5)]"
            : "border-white/90 bg-white/82 shadow-[0_12px_32px_-12px_rgba(36,64,136,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]"
        }`}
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
              className={`h-7 w-7 rounded-full object-cover object-top shadow-xs transition-transform duration-300 group-hover:scale-105 ${
                overSky
                  ? "ring-2 ring-white/80 bg-sky-100"
                  : "ring-2 ring-sky-200 bg-sky-50"
              }`}
            />
            <span
              className={`font-display text-base font-semibold tracking-wide whitespace-nowrap ${
                overSky
                  ? "text-white drop-shadow-[0_1px_4px_rgba(18,44,108,0.45)]"
                  : "text-[#172342]"
              }`}
            >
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
                        className={`relative inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                          active
                            ? "text-white"
                            : overSky
                              ? "text-white/95 hover:text-white"
                              : "text-[#1f3159] hover:text-[#111c36]"
                        }`}
                      >
                        {hovered && !active && (
                          <motion.span
                            layoutId="nav-hover-pill"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className={`absolute inset-0 rounded-full ${
                              overSky ? "bg-white/20" : "bg-sky-100/85"
                            }`}
                          />
                        )}
                        {active && (
                          <motion.span
                            layoutId="nav-active-pill"
                            transition={{ type: "spring", stiffness: 380, damping: 30 }}
                            className={`absolute inset-0 rounded-full ${
                              overSky
                                ? "bg-[#153e85]/78 ring-1 ring-white/45 shadow-[0_2px_12px_rgba(18,52,130,0.4)]"
                                : "bg-gradient-to-r from-[#2b62cb] via-[#5168e0] to-[#9b5fb2] shadow-[0_4px_14px_-4px_rgba(47,93,184,0.5)]"
                            }`}
                          />
                        )}
                        {active && (
                          <motion.span
                            layoutId="nav-active-underline"
                            transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute bottom-[2px] left-3 right-3 h-[1.5px] rounded-full bg-gradient-to-r from-[#fff3b0] via-[#ffd466] to-[#f9a8d4]"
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

                      {/* Smooth Glassmorphism Dropdown */}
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
                            <div className="rounded-2xl border border-white/90 bg-white/88 backdrop-blur-xl shadow-[0_18px_40px_-14px_rgba(24,52,120,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] p-1.5 space-y-0.5">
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
                                        ? "bg-gradient-to-r from-sky-100/90 via-purple-50 to-pink-50/90 text-[#172342]"
                                        : "text-[#24365b] hover:bg-sky-50/90 hover:text-[#172342]"
                                    }`}
                                  >
                                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-100 to-purple-100 border border-white/90 text-[#2b62cb] group-hover:scale-105 transition-transform">
                                      <sub.icon className="w-3.5 h-3.5" />
                                    </span>
                                    <span className="min-w-0">
                                      <span className="block text-xs font-semibold leading-snug">
                                        {sub.label}
                                      </span>
                                      <span className="block text-[11px] text-[#55668c] leading-tight mt-0.5">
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
                    className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                      active
                        ? "text-white"
                        : overSky
                          ? "text-white/95 hover:text-white"
                          : "text-[#1f3159] hover:text-[#111c36]"
                    }`}
                  >
                    {hovered && !active && (
                      <motion.span
                        layoutId="nav-hover-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className={`absolute inset-0 rounded-full ${
                          overSky ? "bg-white/20" : "bg-sky-100/85"
                        }`}
                      />
                    )}
                    {active && (
                      <motion.span
                        layoutId="nav-active-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className={`absolute inset-0 rounded-full ${
                          overSky
                            ? "bg-[#153e85]/78 ring-1 ring-white/45 shadow-[0_2px_12px_rgba(18,52,130,0.4)]"
                            : "bg-gradient-to-r from-[#2b62cb] via-[#5168e0] to-[#9b5fb2] shadow-[0_4px_14px_-4px_rgba(47,93,184,0.5)]"
                        }`}
                      />
                    )}
                    {active && (
                      <motion.span
                        layoutId="nav-active-underline"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute bottom-[2px] left-3 right-3 h-[1.5px] rounded-full bg-gradient-to-r from-[#fff3b0] via-[#ffd466] to-[#f9a8d4]"
                      />
                    )}
                    <item.icon className="relative z-10 w-3.5 h-3.5 hidden lg:inline-block" />
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </LayoutGroup>

          {/* Compact Glass Admin Pill & Mobile Toggle */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/admin"
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all duration-200 hover:scale-[1.03] ${
                overSky
                  ? "border-white/50 bg-white/20 text-white hover:bg-white/30 hover:border-amber-200/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.42)]"
                  : "border-white/95 bg-white/85 text-[#1f3159] hover:border-amber-300 hover:text-[#2b62cb] shadow-xs"
              }`}
            >
              <Lock className={`w-3 h-3 ${overSky ? "text-[#ffe596]" : "text-[#2b62cb]"}`} />
              Admin
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className={`md:hidden rounded-full border p-1.5 transition ${
                overSky
                  ? "border-white/45 bg-white/20 text-white hover:bg-white/30"
                  : "border-white/90 bg-white/88 text-[#172342] hover:bg-white"
              }`}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Smooth Frosted Glass Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto md:hidden mx-auto max-w-6xl mt-2 rounded-2xl border border-white/90 bg-white/92 backdrop-blur-xl shadow-[0_18px_40px_-16px_rgba(32,58,128,0.28)] px-3 py-2.5 space-y-1 overflow-hidden"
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
                          ? "bg-gradient-to-r from-[#2b62cb] via-[#5168e0] to-[#9b5fb2] text-white shadow-xs"
                          : "text-[#1f3159] hover:bg-sky-100/75"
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
                              className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#2c406a] hover:bg-sky-50"
                            >
                              <sub.icon className="w-3.5 h-3.5 text-[#2b62cb]" />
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
                        ? "bg-gradient-to-r from-[#2b62cb] via-[#5168e0] to-[#9b5fb2] text-white shadow-xs"
                        : "text-[#1f3159] hover:bg-sky-100/75"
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
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-[#1e325c] bg-sky-50/90 border border-sky-200/70 mt-1.5"
            >
              <Lock className="w-3.5 h-3.5 text-[#2b62cb]" />
              Admin Studio
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
