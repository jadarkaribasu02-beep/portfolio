import Link from "next/link";
import { FileText, Github, Globe, Linkedin, Mail } from "lucide-react";
import type { SiteProfile } from "@/types/cms";

export function PublicFooter({ profile }: { profile: SiteProfile }) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto relative z-10 border-t border-white/75 bg-white/45 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div>
          <p className="font-display text-lg font-semibold text-[#172342]">
            {profile.owner_name}
          </p>
          <p className="mt-0.5 text-xs text-[#4f6084]">
            © {year} {profile.owner_name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-sm text-[#31446b]">
          {profile.resume_media?.public_url && (
            <a
              href={profile.resume_media.public_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/70 px-3 py-1.5 text-xs font-medium backdrop-blur-md hover:-translate-y-0.5 hover:border-amber-300 hover:text-[#2b62cb] transition"
            >
              <FileText className="w-3.5 h-3.5" /> Resume
            </a>
          )}
          {profile.email && (
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/70 px-3 py-1.5 text-xs font-medium backdrop-blur-md hover:-translate-y-0.5 hover:border-amber-300 hover:text-[#2b62cb] transition"
            >
              <Mail className="w-3.5 h-3.5" /> Email
            </a>
          )}
          {profile.github_url && (
            <a
              href={profile.github_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/70 px-3 py-1.5 text-xs font-medium backdrop-blur-md hover:-translate-y-0.5 hover:border-amber-300 hover:text-[#2b62cb] transition"
            >
              <Github className="w-3.5 h-3.5" /> GitHub
            </a>
          )}
          {profile.linkedin_url && (
            <a
              href={profile.linkedin_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/70 px-3 py-1.5 text-xs font-medium backdrop-blur-md hover:-translate-y-0.5 hover:border-amber-300 hover:text-[#2b62cb] transition"
            >
              <Linkedin className="w-3.5 h-3.5" /> LinkedIn
            </a>
          )}
          {profile.website_url && (
            <a
              href={profile.website_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/85 bg-white/70 px-3 py-1.5 text-xs font-medium backdrop-blur-md hover:-translate-y-0.5 hover:border-amber-300 hover:text-[#2b62cb] transition"
            >
              <Globe className="w-3.5 h-3.5" /> Website
            </a>
          )}
          <Link
            href="/admin"
            className="text-xs font-semibold text-[#3f5580] hover:text-[#2b62cb] transition ml-1"
          >
            Admin →
          </Link>
        </div>
      </div>
    </footer>
  );
}
