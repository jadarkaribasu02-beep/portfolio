"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Camera,
  Code2,
  ExternalLink,
  FolderKanban,
  Heart,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { InstagramIcon } from "@/components/InstagramIcon";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

const ADMIN_LINKS = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/about", label: "About & Learning", icon: UserCheck },
  { href: "/admin/skills", label: "Skills & Categories", icon: Sparkles },
  { href: "/admin/grind", label: "Grind Platforms", icon: Code2 },
  { href: "/admin/interests", label: "Things I Love", icon: Heart },
  { href: "/admin/blur", label: "Blur Reels", icon: InstagramIcon },
  { href: "/admin/media", label: "Media Library", icon: Images },
  { href: "/admin/albums", label: "Albums", icon: Camera },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban },
  { href: "/admin/settings", label: "Settings & Profile", icon: Settings },
];

export function AdminShell({
  userEmail,
  children,
}: {
  userEmail: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.push("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center gap-2.5 px-2 py-2 mb-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Camera className="w-4 h-4" />
          </span>
          <div>
            <p className="text-sm font-semibold text-neutral-900">Media CMS</p>
            <p className="text-[11px] font-mono-meta text-neutral-500">Admin Studio</p>
          </div>
        </div>

        <nav className="space-y-1">
          {ADMIN_LINKS.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-neutral-700 hover:bg-neutral-100"
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 pt-4 border-t border-[#e7e2d8]">
        <Link
          href="/gallery"
          target="_blank"
          className="flex items-center justify-between rounded-xl border border-[#e7e2d8] bg-[#faf8f5] px-3.5 py-2.5 text-xs font-semibold text-neutral-700 hover:border-indigo-300 hover:text-indigo-700 transition"
        >
          <span>View Public Gallery</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>

        <div className="rounded-xl bg-neutral-50 border border-[#e7e2d8] p-3">
          <p className="text-[11px] text-neutral-500">Signed in as</p>
          <p className="text-xs font-medium text-neutral-900 truncate mt-0.5">{userEmail}</p>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 hover:text-rose-700 disabled:opacity-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#faf8f5]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#e7e2d8] bg-white sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full shadow-xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100"
              aria-label="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between border-b border-[#e7e2d8] bg-white/90 backdrop-blur-md px-4 h-14">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="rounded-lg border border-[#e7e2d8] p-2 text-neutral-700"
            aria-label="Open menu"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-neutral-900">Portfolio Media CMS</span>
          <Link
            href="/"
            className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
          >
            Live Site
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
