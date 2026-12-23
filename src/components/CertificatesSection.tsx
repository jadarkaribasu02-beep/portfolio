"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Award, Eye, FileText, Film, Play } from "lucide-react";
import { MediaLightbox } from "@/components/MediaLightbox";
import { formatFileSize } from "@/lib/media-utils";
import type { MediaItemEnriched } from "@/types/cms";

interface CertificatesSectionProps {
  certificates: MediaItemEnriched[];
}

export function CertificatesSection({ certificates }: CertificatesSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  return (
    <section
      id="certificates"
      className="scroll-mt-24 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div className="space-y-1">
          <span className="text-[11px] font-mono-meta uppercase tracking-[0.2em] editorial-kicker">
            Verified Honors &amp; Documents
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-[#f5f0e6]">
            Certificates
          </h2>
          <p className="font-serif-editorial italic text-lg sm:text-xl text-[#b9b5ab]">
            Credentials, awards, and technical documents.
          </p>
        </div>

        <Link
          href="/achievements"
          className="inline-flex items-center gap-1.5 self-start sm:self-auto text-sm font-semibold text-[#9bcab1] hover:text-[#c7e6d6] transition"
        >
          View All{certificates.length > 0 ? ` (${certificates.length})` : ""}{" "}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </motion.div>

      {certificates.length === 0 ? (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.14 }}
          className="editorial-surface rounded-3xl border-dashed border-white/15 p-10 text-center space-y-2"
        >
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ffd447]/10 border border-[#ffd447]/25 text-[#ffd447]">
            <Award className="h-5 w-5" />
          </span>
          <p className="text-base font-semibold text-[#f3efe7]">
            No certificates published yet
          </p>
          <p className="text-xs sm:text-sm text-[#8a877f] max-w-md mx-auto">
            Upload certificates or documents in Admin Studio and assign them to Certificates to display them here.
          </p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {certificates.map((cert, idx) => (
            <motion.article
              key={cert.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 22, scale: 0.96 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{
                duration: prefersReducedMotion ? 0 : 0.48,
                delay: prefersReducedMotion ? 0 : Math.min((idx % 4) * 0.08, 0.28),
                ease: [0.16, 1, 0.3, 1],
              }}
              onClick={() => setLightboxIdx(idx)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setLightboxIdx(idx);
                }
              }}
              aria-label={`Preview certificate: ${cert.title}`}
              className="group editorial-card cursor-pointer rounded-2xl overflow-hidden hover:-translate-y-1 flex flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7fb398]"
            >
              <div className="relative aspect-[4/3] bg-[#161a22] overflow-hidden">
                {cert.media_type === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={cert.thumbnail_url || cert.public_url}
                    alt={cert.caption || cert.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                  />
                ) : cert.media_type === "video" ? (
                  <>
                    {cert.thumbnail_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cert.thumbnail_url}
                        alt={cert.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center bg-[#0e1116] text-[#8a877f]">
                        <Film className="w-8 h-8" />
                      </div>
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#f3efe7] text-[#0e1116] shadow-md">
                        <Play className="w-4 h-4 fill-[#0e1116] ml-0.5" />
                      </span>
                    </span>
                  </>
                ) : (
                  <div className="h-full w-full flex flex-col items-center justify-center gap-2 p-4 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.05] border border-white/12 text-[#9bcab1] group-hover:scale-105 transition-transform">
                      <FileText className="w-6 h-6" />
                    </span>
                    <span className="rounded-full bg-white/[0.06] border border-white/10 px-2.5 py-0.5 text-[10px] font-mono-meta uppercase text-[#c4c0b7]">
                      {cert.file_name.split(".").pop() ?? "PDF"} · {formatFileSize(cert.file_size)}
                    </span>
                  </div>
                )}

                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/40 transition-colors duration-300">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3efe7] px-3 py-1 text-[11px] font-semibold text-[#0e1116] shadow-md opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </span>
                </div>
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-1.5">
                <h3 className="text-sm font-semibold text-[#f3efe7] leading-snug line-clamp-1 group-hover:text-[#9bcab1] transition-colors">
                  {cert.title}
                </h3>
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#8a877f]">
                  <span className="truncate">
                    {cert.caption || cert.category?.name || "Certificate"}
                  </span>
                  <span className="shrink-0 font-mono-meta text-[10px]">
                    {new Date(cert.captured_at || cert.created_at).getFullYear()}
                  </span>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      <MediaLightbox
        items={certificates}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onSelectIndex={setLightboxIdx}
      />
    </section>
  );
}
