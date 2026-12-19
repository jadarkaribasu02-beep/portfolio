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
import { Award, FolderKanban, Heart, Lock, Mail, Menu, Sparkles, User, Wrench, X } from "lucide-react";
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
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hoveredHref, setHoveredHref] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>("overview");
  const [imgFailed, setImgFailed] = useState(false);

  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 18);
  });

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

  return (
    <motion.header
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-2.5 z-40 px-3 sm:px-5 pointer-events-none"
    >
      <div
        className={`pointer-events-auto mx-auto max-w-6xl rounded-full border transition-all duration-300 backdrop-blur-xl ${
          scrolled
            ? "border-[#dfd9cd] bg-white/90 shadow-[0_10px_30px_-12px_rgba(23,23,23,0.14)]"
            : "border-[#e7e2d8]/90 bg-[#faf8f5]/80 shadow-[0_4px_16px_-8px_rgba(23,23,23,0.06)]"
        }`}
      >
        <div className="flex items-center justify-between px-3 sm:px-4 h-12">
          {/* Dynamic Portrait Logo + Name */}
          <Link
            href="/"
            onClick={(e) => handleNavClick(e, NAV_LINKS[0])}
            className="flex items-center gap-2 group shrink-0"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={displaySrc}
              alt={ownerName}
              onError={() => setImgFailed(true)}
              className="h-7 w-7 rounded-full object-cover object-top ring-1 ring-[#d8d0c2] bg-[#f4efe7] shadow-2xs transition-transform duration-300 group-hover:scale-105"
            />
            <span className="font-display text-base font-semibold tracking-wide text-neutral-900 whitespace-nowrap">
              {ownerName}
            </span>
          </Link>

          {/* Desktop Animated Navigation */}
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
                      active ? "text-white" : "text-neutral-600 hover:text-neutral-900"
                    }`}
                  >
                    {hovered && !active && (
                      <motion.span
                        layoutId="nav-hover-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-neutral-200/65"
                      />
                    )}
                    {active && (
                      <motion.span
                        layoutId="nav-active-pill"
                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                        className="absolute inset-0 rounded-full bg-neutral-900 shadow-xs"
                      />
                    )}
                    {active && (
                      <motion.span
                        layoutId="nav-active-underline"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute bottom-[2px] left-3 right-3 h-[1.5px] rounded-full bg-gradient-to-r from-emerald-400 via-emerald-300 to-teal-300"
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

          {/* Compact Admin Button & Mobile Toggle */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[#dfd9cd] bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-700 hover:border-neutral-400 hover:text-neutral-950 transition"
            >
              <Lock className="w-3 h-3 text-neutral-600" />
              Admin
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="md:hidden rounded-full border border-[#e7e2d8] bg-white p-1.5 text-neutral-700 hover:bg-neutral-50 transition"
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
            className="pointer-events-auto md:hidden mx-auto max-w-6xl mt-2 rounded-2xl border border-[#e7e2d8] bg-white/95 backdrop-blur-xl shadow-lg px-3 py-2.5 space-y-1 overflow-hidden"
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
                        ? "bg-neutral-900 text-white"
                        : "text-neutral-700 hover:bg-neutral-100"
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
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-neutral-800 bg-[#faf8f5] border border-[#e7e2d8] mt-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              Admin Studio
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
