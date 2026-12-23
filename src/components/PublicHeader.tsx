"use client";

import { useEffect, useState } from "react";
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
  FolderKanban,
  Heart,
  Lock,
  Mail,
  Menu,
  Sparkles,
  User,
  Wrench,
  X,
} from "lucide-react";
import { InstagramIcon } from "@/components/InstagramIcon";
import { scrollToSectionElement } from "@/components/SmoothScrollProvider";

interface NavItem {
  href: string;
  label: string;
  sectionId: string | null;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_LINKS: NavItem[] = [
  { href: "/", label: "Overview", sectionId: "overview", icon: Sparkles },
  { href: "/#about", label: "About", sectionId: "about", icon: User },
  { href: "/#skills", label: "Skills", sectionId: "skills", icon: Wrench },
  { href: "/projects", label: "Projects", sectionId: "projects", icon: FolderKanban },
  { href: "/#things-i-love", label: "Interests", sectionId: "things-i-love", icon: Heart },
  { href: "/#blur", label: "Blur", sectionId: "blur", icon: InstagramIcon },
  { href: "/#contact", label: "Contact", sectionId: "contact", icon: Mail },
  { href: "/achievements", label: "Certificates", sectionId: null, icon: Award },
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
  const [scrolledPastHero, setScrolledPastHero] = useState(false);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>("overview");
  const [imgFailed, setImgFailed] = useState(false);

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

  // Scroll-spy for Home Page sections so active pill tracks user scroll automatically
  useEffect(() => {
    if (pathname !== "/") return;

    const sectionIds = [
      "overview",
      "about",
      "skills",
      "projects",
      "things-i-love",
      "blur",
      "contact",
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

      const offset = 150;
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
      if (item.sectionId) {
        return activeSection === item.sectionId;
      }
      return false;
    }
    if (item.href.startsWith("/#")) return false;
    return item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
  }

  function handleNavClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    item: NavItem,
    closeMobile = false
  ) {
    if (closeMobile) setMobileOpen(false);

    if (pathname === "/" && item.sectionId) {
      const target = document.getElementById(item.sectionId);
      if (target) {
        e.preventDefault();
        setActiveSection(item.sectionId);
        window.dispatchEvent(new CustomEvent("portfolio:nav-scroll"));
        scrollToSectionElement(target);
        const nextUrl = item.sectionId === "overview" ? "/" : `/#${item.sectionId}`;
        window.history.replaceState(null, "", nextUrl);
      }
    }
  }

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
        className={`pointer-events-auto mx-auto max-w-6xl rounded-full border transition-all duration-300 backdrop-blur-xl ${
          overSky
            ? "border-white/45 bg-[linear-gradient(120deg,rgba(24,96,196,0.34)_0%,rgba(66,134,228,0.28)_55%,rgba(136,118,214,0.26)_100%)] shadow-[0_10px_30px_-10px_rgba(16,46,120,0.42),inset_0_1px_0_rgba(255,255,255,0.48)]"
            : "border-white/85 bg-white/72 shadow-[0_12px_32px_-12px_rgba(36,64,136,0.2),inset_0_1px_0_rgba(255,255,255,0.92)]"
        }`}
      >
        <div className="flex items-center justify-between px-3 sm:px-4 h-12">
          {/* Dynamic Portrait Logo + Name */}
          <Link
            href="/"
            onClick={(e) => handleNavClick(e, NAV_LINKS[0])}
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
              className={`font-display text-base font-semibold tracking-wide whitespace-nowrap transition-colors duration-300 ${
                overSky ? "text-white drop-shadow-[0_1px_4px_rgba(18,44,108,0.45)]" : "text-[#172342]"
              }`}
            >
              {ownerName}
            </span>
          </Link>

          {/* Desktop Animated Glass Navigation */}
          <LayoutGroup id="public-desktop-nav">
            <nav
              className="hidden md:flex items-center gap-0.5"
              onMouseLeave={() => setHoveredHref(null)}
            >
              {NAV_LINKS.map((item) => {
                const active = isNavItemActive(item);
                const hovered = hoveredHref === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item)}
                    onMouseEnter={() => setHoveredHref(item.href)}
                    className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors duration-200 ${
                      active
                        ? "text-white"
                        : overSky
                          ? "text-white/90 hover:text-white"
                          : "text-[#36496e] hover:text-[#172342]"
                    }`}
                  >
                    {hovered && !active && (
                      <motion.span
                        layoutId="nav-hover-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className={`absolute inset-0 rounded-full ${
                          overSky ? "bg-white/18" : "bg-sky-100/80"
                        }`}
                      />
                    )}
                    {active && (
                      <motion.span
                        layoutId="nav-active-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className={`absolute inset-0 rounded-full ${
                          overSky
                            ? "bg-[#153e85]/72 ring-1 ring-white/45 shadow-[0_2px_12px_rgba(18,52,130,0.4)]"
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
                    <item.icon
                      className={`relative z-10 w-3.5 h-3.5 ${
                        item.sectionId === "blur" ? "inline-block" : "hidden lg:inline-block"
                      }`}
                    />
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
              className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all ${
                overSky
                  ? "border-white/50 bg-white/18 text-white hover:bg-white/28 hover:border-amber-200/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]"
                  : "border-white/90 bg-white/80 text-[#23355c] hover:border-amber-300/90 hover:text-[#2b62cb] shadow-xs"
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
                  : "border-white/90 bg-white/85 text-[#172342] hover:bg-white"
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
            className="pointer-events-auto md:hidden mx-auto max-w-6xl mt-2 rounded-2xl border border-white/85 bg-white/88 backdrop-blur-xl shadow-[0_18px_40px_-16px_rgba(32,58,128,0.28)] px-3 py-2.5 space-y-1 overflow-hidden"
          >
            {NAV_LINKS.map((item, idx) => {
              const active = isNavItemActive(item);
              return (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.03, duration: 0.18 }}
                >
                  <Link
                    href={item.href}
                    onClick={(e) => handleNavClick(e, item, true)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition ${
                      active
                        ? "bg-gradient-to-r from-[#2b62cb] via-[#5168e0] to-[#9b5fb2] text-white shadow-xs"
                        : "text-[#24365b] hover:bg-sky-100/70"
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
