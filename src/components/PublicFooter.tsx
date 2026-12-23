import Link from "next/link";
import { FileText, Github, Globe, Linkedin, Mail } from "lucide-react";
import type { SiteProfile } from "@/types/cms";

export function PublicFooter({ profile }: { profile: SiteProfile }) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto relative z-10 border-t border-white/[0.08] bg-[#090b0e]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-9 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
        <div>
          <p className="font-script-name text-2xl text-[#f3efe7] leading-none">
            {profile.owner_name}
          </p>
          <p className="mt-1.5 text-xs font-serif-editorial italic text-[#8a877f]">
            © {year} {profile.owner_name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-sm text-[#c4c0b7]">
          {profile.resume_media?.public_url && (
            <a
              href={profile.resume_media.public_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs font-medium hover:-translate-y-0.5 hover:border-[#7fb398]/50 hover:text-white transition"
            >
              <FileText className="w-3.5 h-3.5" /> Resume
            </a>
          )}
          {profile.email && (
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs font-medium hover:-translate-y-0.5 hover:border-[#7fb398]/50 hover:text-white transition"
            >
              <Mail className="w-3.5 h-3.5" /> Email
            </a>
          )}
          {profile.github_url && (
            <a
              href={profile.github_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs font-medium hover:-translate-y-0.5 hover:border-[#7fb398]/50 hover:text-white transition"
            >
              <Github className="w-3.5 h-3.5" /> GitHub
            </a>
          )}
          {profile.linkedin_url && (
            <a
              href={profile.linkedin_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs font-medium hover:-translate-y-0.5 hover:border-[#7fb398]/50 hover:text-white transition"
            >
              <Linkedin className="w-3.5 h-3.5" /> LinkedIn
            </a>
          )}
          {profile.website_url && (
            <a
              href={profile.website_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.03] px-3 py-1.5 text-xs font-medium hover:-translate-y-0.5 hover:border-[#7fb398]/50 hover:text-white transition"
            >
              <Globe className="w-3.5 h-3.5" /> Website
            </a>
          )}
          <Link
            href="/admin"
            className="text-xs font-semibold text-[#8cc2a6] hover:text-[#b4dec7] transition ml-1"
          >
            Admin →
          </Link>
        </div>
      </div>
    </footer>
  );
}
