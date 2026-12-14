import Link from "next/link";
import { Github, Globe, Linkedin, Mail } from "lucide-react";
import type { SiteProfile } from "@/types/cms";

export function PublicFooter({ profile }: { profile: SiteProfile }) {
  return (
    <footer className="mt-auto border-t border-[#e7e2d8] bg-white/70">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <p className="text-sm font-semibold text-neutral-900">{profile.owner_name}</p>
          <p className="mt-1 text-xs text-neutral-500">
            Powered by Supabase Storage & PostgreSQL Dynamic Media CMS
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-sm text-neutral-600">
          {profile.email && (
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e7e2d8] bg-white px-3 py-1.5 text-xs font-medium hover:border-indigo-300 hover:text-indigo-700 transition"
            >
              <Mail className="w-3.5 h-3.5" /> Email
            </a>
          )}
          {profile.github_url && (
            <a
              href={profile.github_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e7e2d8] bg-white px-3 py-1.5 text-xs font-medium hover:border-indigo-300 hover:text-indigo-700 transition"
            >
              <Github className="w-3.5 h-3.5" /> GitHub
            </a>
          )}
          {profile.linkedin_url && (
            <a
              href={profile.linkedin_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e7e2d8] bg-white px-3 py-1.5 text-xs font-medium hover:border-indigo-300 hover:text-indigo-700 transition"
            >
              <Linkedin className="w-3.5 h-3.5" /> LinkedIn
            </a>
          )}
          {profile.website_url && (
            <a
              href={profile.website_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e7e2d8] bg-white px-3 py-1.5 text-xs font-medium hover:border-indigo-300 hover:text-indigo-700 transition"
            >
              <Globe className="w-3.5 h-3.5" /> Website
            </a>
          )}
          <Link
            href="/admin"
            className="text-xs font-medium text-neutral-500 hover:text-indigo-600 transition ml-1"
          >
            Manage Content →
          </Link>
        </div>
      </div>
    </footer>
  );
}
