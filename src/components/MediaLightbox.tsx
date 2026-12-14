"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Maximize2,
  Minimize2,
  Tag,
  X,
} from "lucide-react";
import { formatDuration, formatFileSize } from "@/lib/media-utils";
import type { MediaItemEnriched } from "@/types/cms";

interface MediaLightboxProps {
  items: MediaItemEnriched[];
  activeIndex: number | null;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}

export function MediaLightbox({
  items,
  activeIndex,
  onClose,
  onSelectIndex,
}: MediaLightboxProps) {
  const [zoomed, setZoomed] = useState(false);

  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < items.length;
  const current = isOpen ? items[activeIndex] : null;

  useEffect(() => {
    setZoomed(false);
  }, [activeIndex]);

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && activeIndex !== null) {
        onSelectIndex((activeIndex - 1 + items.length) % items.length);
      } else if (e.key === "ArrowRight" && activeIndex !== null) {
        onSelectIndex((activeIndex + 1) % items.length);
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, activeIndex, items.length, onClose, onSelectIndex]);

  if (!isOpen || !current || activeIndex === null) return null;

  const goPrev = () => onSelectIndex((activeIndex - 1 + items.length) % items.length);
  const goNext = () => onSelectIndex((activeIndex + 1) % items.length);
  const dateLabel = new Date(current.captured_at || current.created_at).toLocaleDateString(
    "en-US",
    { year: "numeric", month: "short", day: "numeric" }
  );

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col lg:flex-row bg-neutral-950/95 text-white backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={current.title}
    >
      {/* Main Media Stage */}
      <div className="relative flex-1 flex items-center justify-center p-4 sm:p-8 min-h-0 overflow-hidden">
        {/* Top bar controls */}
        <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between pointer-events-none">
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-black/55 px-3.5 py-1.5 text-xs font-mono-meta text-neutral-200 border border-white/10">
            <span>
              {activeIndex + 1} / {items.length}
            </span>
            {current.media_type === "video" && current.duration_seconds ? (
              <span className="text-indigo-300">· {formatDuration(current.duration_seconds)}</span>
            ) : null}
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {current.media_type === "image" && (
              <button
                type="button"
                onClick={() => setZoomed((z) => !z)}
                className="rounded-full bg-black/55 p-2.5 text-neutral-200 hover:bg-white/15 border border-white/10 transition"
                title={zoomed ? "Fit to screen" : "Zoom image"}
              >
                {zoomed ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            )}
            <a
              href={current.public_url}
              target="_blank"
              rel="noreferrer"
              download={current.file_name}
              className="rounded-full bg-black/55 p-2.5 text-neutral-200 hover:bg-white/15 border border-white/10 transition"
              title="Open / Download original"
            >
              <Download className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-black/55 p-2.5 text-neutral-200 hover:bg-white/15 border border-white/10 transition"
              title="Close (Esc)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Previous / Next buttons */}
        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous item"
              className="absolute left-3 sm:left-5 z-20 rounded-full bg-black/50 p-3 text-white hover:bg-white/20 border border-white/10 transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next item"
              className="absolute right-3 sm:right-5 z-20 rounded-full bg-black/50 p-3 text-white hover:bg-white/20 border border-white/10 transition"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Media renderer */}
        {current.media_type === "image" ? (
          <div
            className={`max-h-full max-w-full ${
              zoomed ? "overflow-auto cursor-zoom-out" : "flex items-center justify-center cursor-zoom-in"
            }`}
            onClick={() => setZoomed((z) => !z)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.public_url}
              alt={current.caption || current.title}
              className={
                zoomed
                  ? "max-w-none w-auto h-auto rounded-lg shadow-2xl"
                  : "max-h-[82vh] max-w-full w-auto h-auto object-contain rounded-lg shadow-2xl transition-transform duration-300"
              }
            />
          </div>
        ) : current.media_type === "video" ? (
          <div className="w-full max-w-4xl flex items-center justify-center">
            <video
              key={current.id}
              src={current.public_url}
              poster={current.thumbnail_url ?? undefined}
              controls
              autoPlay
              playsInline
              className="max-h-[80vh] w-full rounded-xl bg-black shadow-2xl border border-white/10"
            />
          </div>
        ) : (
          <div className="w-full max-w-4xl h-[75vh] flex flex-col rounded-2xl bg-neutral-900 border border-white/10 overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 bg-neutral-900/90">
              <div className="flex items-center gap-2.5 text-sm font-medium">
                <FileText className="w-4 h-4 text-indigo-400" />
                <span className="truncate">{current.file_name}</span>
              </div>
              <a
                href={current.public_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500 transition"
              >
                Open Full Document <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            {current.mime_type === "application/pdf" ? (
              <iframe
                src={current.public_url}
                title={current.title}
                className="w-full flex-1 bg-white"
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                <FileText className="w-16 h-16 text-indigo-400 mb-4" />
                <p className="text-lg font-medium mb-1">{current.title}</p>
                <p className="text-sm text-neutral-400 mb-6">
                  {current.file_name} · {formatFileSize(current.file_size)}
                </p>
                <a
                  href={current.public_url}
                  target="_blank"
                  rel="noreferrer"
                  download={current.file_name}
                  className="inline-flex items-center gap-2 rounded-xl bg-white text-neutral-900 px-5 py-2.5 text-sm font-semibold hover:bg-neutral-200 transition"
                >
                  <Download className="w-4 h-4" /> Download File
                </a>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Metadata Inspector */}
      <aside className="w-full lg:w-88 shrink-0 border-t lg:border-t-0 lg:border-l border-white/10 bg-neutral-900/80 p-5 sm:p-6 overflow-y-auto max-h-[34vh] lg:max-h-full">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {current.category && (
            <span
              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium border"
              style={{
                borderColor: `${current.category.color}55`,
                backgroundColor: `${current.category.color}20`,
                color: "#E0E7FF",
              }}
            >
              {current.category.name}
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-xs text-neutral-400 font-mono-meta">
            <Calendar className="w-3.5 h-3.5" /> {dateLabel}
          </span>
        </div>

        <h2 className="text-xl font-semibold text-white leading-snug">{current.title}</h2>
        {current.caption && (
          <p className="mt-2 text-sm font-medium text-indigo-200">{current.caption}</p>
        )}
        {current.description && (
          <p className="mt-3 text-sm leading-relaxed text-neutral-300 whitespace-pre-line">
            {current.description}
          </p>
        )}

        {current.albums.length > 0 && (
          <div className="mt-5 pt-4 border-t border-white/10">
            <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2">Collections</p>
            <div className="flex flex-wrap gap-2">
              {current.albums.map((album) => (
                <span
                  key={album.id}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-xs text-neutral-100"
                >
                  <FolderOpen className="w-3.5 h-3.5 text-indigo-300" />
                  {album.title}
                </span>
              ))}
            </div>
          </div>
        )}

        {current.projects.length > 0 && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2">
              Linked Projects
            </p>
            <div className="flex flex-wrap gap-2">
              {current.projects.map((proj) => (
                <Link
                  key={`${proj.id}-${proj.role}`}
                  href={`/projects/${proj.slug}`}
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500/20 border border-indigo-400/30 px-2.5 py-1 text-xs text-indigo-100 hover:bg-indigo-500/30 transition"
                >
                  {proj.title}
                </Link>
              ))}
            </div>
          </div>
        )}

        {current.tags.length > 0 && (
          <div className="mt-4 pt-4 border-t border-white/10">
            <p className="text-xs uppercase tracking-wider text-neutral-400 mb-2">Tags</p>
            <div className="flex flex-wrap gap-1.5">
              {current.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-md bg-white/5 px-2 py-0.5 text-xs text-neutral-300"
                >
                  <Tag className="w-3 h-3 text-neutral-400" />
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-white/10 text-xs font-mono-meta text-neutral-400 space-y-1">
          <p>File: {current.file_name}</p>
          <p>Size: {formatFileSize(current.file_size)}</p>
          {current.width && current.height ? (
            <p>
              Resolution: {current.width} × {current.height}
            </p>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
