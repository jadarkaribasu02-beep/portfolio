"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Github,
  Linkedin,
  Loader2,
  Mail,
  MapPin,
  Send,
} from "lucide-react";
import type { SiteProfile } from "@/types/cms";

interface ContactSectionProps {
  profile: SiteProfile;
  deliveryConfigured: boolean;
}

export function ContactSection({ profile, deliveryConfigured }: ContactSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "unconfigured" | "error";
    text: string;
  } | null>(null);

  const hasEmail = Boolean(profile.email?.trim());
  const hasGithub = Boolean(profile.github_url?.trim());
  const hasLinkedin = Boolean(profile.linkedin_url?.trim());

  async function handleCopyEmail() {
    if (!profile.email) return;
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  }

  function buildMailtoHref() {
    if (!profile.email) return "#";
    const subject = encodeURIComponent(
      `Portfolio Inquiry from ${name.trim() || "Visitor"}`
    );
    const body = encodeURIComponent(
      `Name: ${name.trim() || "-"}\nEmail: ${email.trim() || "-"}\n\n${message.trim()}`
    );
    return `mailto:${profile.email}?subject=${subject}&body=${body}`;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setStatus(null);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
        }),
      });
      const json = await res.json();

      if (res.ok && json.delivered) {
        setStatus({
          type: "success",
          text: "Your message was sent successfully.",
        });
        setName("");
        setEmail("");
        setMessage("");
        return;
      }

      if (res.status === 503 || json.configured === false) {
        setStatus({
          type: "unconfigured",
          text:
            json.error ||
            "Direct server email delivery is not configured yet. Use the email link to open your mail client directly.",
        });
        return;
      }

      setStatus({
        type: "error",
        text: json.error || "Unable to send message right now.",
      });
    } catch {
      setStatus({
        type: "error",
        text: "Network error while sending message.",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <section
      id="contact"
      className="scroll-mt-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6"
    >
      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.14 }}
        transition={{ duration: prefersReducedMotion ? 0 : 0.52, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono-meta uppercase tracking-wider fantasy-section-kicker">
              Get In Touch
            </span>
            <h2 className="font-display text-3xl sm:text-4xl text-[#172342] mt-1">
              Contact &amp; Connect
            </h2>
          </div>
          {profile.location && (
            <span className="inline-flex items-center gap-1.5 text-xs font-mono-meta text-[#4f6084]">
              <MapPin className="w-3.5 h-3.5 text-[#3b6fd8]" />
              {profile.location}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Contact Info & Social Links from CMS Settings */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.985 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.14 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.48, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 fantasy-glass rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-6"
          >
            <div className="space-y-2">
              <h3 className="text-lg font-semibold text-[#172342]">
                Let&rsquo;s build something meaningful
              </h3>
              <p className="text-sm text-[#43557a] leading-relaxed">
                Reach out for collaborations, engineering roles, hackathon builds, or project discussions.
              </p>
            </div>

            <div className="space-y-3">
              {/* Email */}
              <div className="fantasy-glass-soft rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300/80">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/85 border border-white/95 text-[#2f5db8]">
                    <Mail className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono-meta uppercase text-[#55668c]">
                      Email
                    </p>
                    {hasEmail ? (
                      <a
                        href={`mailto:${profile.email}`}
                        className="block text-sm font-medium text-[#172342] hover:text-[#2b62cb] truncate"
                      >
                        {profile.email}
                      </a>
                    ) : (
                      <p className="text-xs text-[#55668c]">
                        Not configured in Admin Settings
                      </p>
                    )}
                  </div>
                </div>
                {hasEmail && (
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="shrink-0 rounded-lg border border-white/85 bg-white/80 p-2 text-[#43557a] hover:text-[#2b62cb] transition"
                    title="Copy email address"
                  >
                    {copiedEmail ? (
                      <Check className="w-3.5 h-3.5 text-amber-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              {/* GitHub */}
              <div className="fantasy-glass-soft rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300/80">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/85 border border-white/95 text-[#7c5cc4]">
                    <Github className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono-meta uppercase text-[#55668c]">
                      GitHub
                    </p>
                    {hasGithub ? (
                      <a
                        href={profile.github_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-medium text-[#172342] hover:text-[#2b62cb] truncate max-w-full"
                      >
                        <span className="truncate">
                          {profile.github_url.replace(/^https?:\/\/(www\.)?/, "")}
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#6c7da3]" />
                      </a>
                    ) : (
                      <p className="text-xs text-[#55668c]">
                        Not configured in Admin Settings
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* LinkedIn */}
              <div className="fantasy-glass-soft rounded-2xl p-3.5 flex items-center justify-between gap-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300/80">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/85 border border-white/95 text-[#c64f95]">
                    <Linkedin className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono-meta uppercase text-[#55668c]">
                      LinkedIn
                    </p>
                    {hasLinkedin ? (
                      <a
                        href={profile.linkedin_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-medium text-[#172342] hover:text-[#2b62cb] truncate max-w-full"
                      >
                        <span className="truncate">
                          {profile.linkedin_url.replace(/^https?:\/\/(www\.)?/, "")}
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#6c7da3]" />
                      </a>
                    ) : (
                      <p className="text-xs text-[#55668c]">
                        Add LinkedIn URL in Admin Settings
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Contact Message Form */}
          <motion.form
            initial={prefersReducedMotion ? false : { opacity: 0, y: 16, scale: 0.985 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.14 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            onSubmit={handleSubmit}
            className="lg:col-span-7 fantasy-glass rounded-3xl p-6 sm:p-7 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-semibold text-[#172342]">Send a Message</h3>
              {!deliveryConfigured && (
                <span className="rounded-full border border-amber-200/90 bg-amber-50/85 px-2.5 py-0.5 text-[11px] font-medium text-amber-900">
                  Server mailer not configured · Email app fallback ready
                </span>
              )}
            </div>

            {status && (
              <div
                className={`rounded-2xl border p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  status.type === "success"
                    ? "border-emerald-200/90 bg-emerald-50/85 text-emerald-900"
                    : status.type === "unconfigured"
                      ? "border-amber-200/90 bg-amber-50/85 text-amber-950"
                      : "border-rose-200/90 bg-rose-50/85 text-rose-900"
                }`}
              >
                <span className="flex items-start gap-2">
                  {status.type === "success" ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{status.text}</span>
                </span>
                {status.type === "unconfigured" && hasEmail && (
                  <a
                    href={buildMailtoHref()}
                    className="fantasy-btn-primary shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition"
                  >
                    <Mail className="w-3.5 h-3.5" /> Open Email App
                  </a>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="contact-name"
                  className="block text-xs font-semibold text-[#2b3f66] mb-1.5"
                >
                  Your Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-xl border border-white/90 bg-white/65 px-3.5 py-2.5 text-sm text-[#172342] placeholder:text-[#7182a6] focus:border-[#4b7be5] focus:bg-white/90 focus:outline-none focus:ring-2 focus:ring-sky-200/80 transition"
                />
              </div>
              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-semibold text-[#2b3f66] mb-1.5"
                >
                  Your Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-white/90 bg-white/65 px-3.5 py-2.5 text-sm text-[#172342] placeholder:text-[#7182a6] focus:border-[#4b7be5] focus:bg-white/90 focus:outline-none focus:ring-2 focus:ring-sky-200/80 transition"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="block text-xs font-semibold text-[#2b3f66] mb-1.5"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                minLength={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message, idea, or collaboration note..."
                className="w-full rounded-xl border border-white/90 bg-white/65 px-3.5 py-2.5 text-sm text-[#172342] placeholder:text-[#7182a6] focus:border-[#4b7be5] focus:bg-white/90 focus:outline-none focus:ring-2 focus:ring-sky-200/80 transition"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="submit"
                disabled={sending}
                className="fantasy-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold hover:-translate-y-0.5 disabled:opacity-50 transition-all duration-200"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                {sending ? "Sending..." : "Send Message"}
              </button>

              {hasEmail && (
                <a
                  href={buildMailtoHref()}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#43557a] hover:text-[#2b62cb] transition"
                >
                  <Mail className="w-3.5 h-3.5" /> Or email directly via mail client
                </a>
              )}
            </div>
          </motion.form>
        </div>
      </motion.div>
    </section>
  );
}
