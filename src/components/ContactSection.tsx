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
      // Clipboard may be unavailable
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
        setStatus({ type: "success", text: "Your message was sent successfully." });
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

      setStatus({ type: "error", text: json.error || "Unable to send message right now." });
    } catch {
      setStatus({ type: "error", text: "Network error while sending message." });
    } finally {
      setSending(false);
    }
  }

  return (
    <section
      id="contact"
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
            Get In Touch
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold text-[var(--ed-ink)]">
            Contact &amp; Connect
          </h2>
          <p className="font-serif-editorial italic text-lg sm:text-xl text-[var(--ed-ink-2)]">
            Always open to thoughtful conversations and collaborations.
          </p>
        </div>
        {profile.location && (
          <span className="inline-flex items-center gap-1.5 text-xs font-mono-meta text-[var(--ed-ink-3)]">
            <MapPin className="w-3.5 h-3.5 text-[var(--ed-accent)]" />
            {profile.location}
          </span>
        )}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 22, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.14 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.56, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 editorial-surface rounded-3xl p-6 sm:p-7 flex flex-col justify-between space-y-6"
        >
          <div className="space-y-2">
            <h3 className="text-lg font-semibold text-[var(--ed-ink)]">
              Let&rsquo;s build something meaningful
            </h3>
            <p className="text-sm text-[var(--ed-ink-2)] leading-relaxed">
              Reach out for collaborations, engineering roles, hackathon builds, or project discussions.
            </p>
          </div>

          <div className="space-y-3">
            <div className="editorial-surface-soft rounded-2xl p-3.5 flex items-center justify-between gap-3 hover:-translate-y-0.5 hover:border-[var(--ed-accent-border)]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--ed-surface-tint)] border border-[var(--ed-border)] text-[var(--ed-accent)]">
                  <Mail className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-mono-meta uppercase tracking-wider text-[var(--ed-ink-3)]">
                    Email
                  </p>
                  {hasEmail ? (
                    <a
                      href={`mailto:${profile.email}`}
                      className="block text-sm font-medium text-[var(--ed-ink)] hover:text-[var(--ed-accent)] truncate"
                    >
                      {profile.email}
                    </a>
                  ) : (
                    <p className="text-xs text-[var(--ed-ink-3)]">Not configured in Admin Settings</p>
                  )}
                </div>
              </div>
              {hasEmail && (
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="shrink-0 rounded-lg border border-[var(--ed-border-strong)] bg-[var(--ed-surface-tint)] p-2 text-[var(--ed-ink-2)] hover:text-[var(--ed-ink)] hover:border-[var(--ed-accent-border)] transition"
                  title="Copy email address"
                >
                  {copiedEmail ? (
                    <Check className="w-3.5 h-3.5 text-[var(--ed-accent)]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>

            <div className="editorial-surface-soft rounded-2xl p-3.5 flex items-center justify-between gap-3 hover:-translate-y-0.5 hover:border-[var(--ed-accent-border)]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--ed-surface-tint)] border border-[var(--ed-border)] text-[var(--ed-ink)]">
                  <Github className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-mono-meta uppercase tracking-wider text-[var(--ed-ink-3)]">
                    GitHub
                  </p>
                  {hasGithub ? (
                    <a
                      href={profile.github_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-medium text-[var(--ed-ink)] hover:text-[var(--ed-accent)] truncate max-w-full"
                    >
                      <span className="truncate">
                        {profile.github_url.replace(/^https?:\/\/(www\.)?/, "")}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[var(--ed-ink-3)]" />
                    </a>
                  ) : (
                    <p className="text-xs text-[var(--ed-ink-3)]">Not configured in Admin Settings</p>
                  )}
                </div>
              </div>
            </div>

            <div className="editorial-surface-soft rounded-2xl p-3.5 flex items-center justify-between gap-3 hover:-translate-y-0.5 hover:border-[var(--ed-accent-border)]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--ed-surface-tint)] border border-[var(--ed-border)] text-[var(--ed-accent)]">
                  <Linkedin className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-mono-meta uppercase tracking-wider text-[var(--ed-ink-3)]">
                    LinkedIn
                  </p>
                  {hasLinkedin ? (
                    <a
                      href={profile.linkedin_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sm font-medium text-[var(--ed-ink)] hover:text-[var(--ed-accent)] truncate max-w-full"
                    >
                      <span className="truncate">
                        {profile.linkedin_url.replace(/^https?:\/\/(www\.)?/, "")}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[var(--ed-ink-3)]" />
                    </a>
                  ) : (
                    <p className="text-xs text-[var(--ed-ink-3)]">Add LinkedIn URL in Admin Settings</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.form
          initial={prefersReducedMotion ? false : { opacity: 0, y: 22, scale: 0.985 }}
          whileInView={{ opacity: 1, y: 0, scale: 1 }}
          viewport={{ once: true, amount: 0.14 }}
          transition={{ duration: prefersReducedMotion ? 0 : 0.56, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          onSubmit={handleSubmit}
          className="lg:col-span-7 editorial-surface rounded-3xl p-6 sm:p-7 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-semibold text-[var(--ed-ink)]">Send a Message</h3>
            {!deliveryConfigured && (
              <span
                className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: "var(--ed-warn-bg)",
                  borderColor: "var(--ed-warn-border)",
                  color: "var(--ed-warn-ink)",
                }}
              >
                Server mailer not configured · Email app fallback ready
              </span>
            )}
          </div>

          {status && (
            <div
              className="rounded-2xl border p-3.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={
                status.type === "success"
                  ? {
                      backgroundColor: "var(--ed-ok-bg)",
                      borderColor: "var(--ed-ok-border)",
                      color: "var(--ed-ok-ink)",
                    }
                  : status.type === "unconfigured"
                    ? {
                        backgroundColor: "var(--ed-warn-bg)",
                        borderColor: "var(--ed-warn-border)",
                        color: "var(--ed-warn-ink)",
                      }
                    : {
                        backgroundColor: "var(--ed-err-bg)",
                        borderColor: "var(--ed-err-border)",
                        color: "var(--ed-err-ink)",
                      }
              }
            >
              <span className="flex items-start gap-2">
                {status.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{status.text}</span>
              </span>
              {status.type === "unconfigured" && hasEmail && (
                <a
                  href={buildMailtoHref()}
                  className="editorial-btn-primary shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold"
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
                className="block text-xs font-medium text-[var(--ed-ink-2)] mb-1.5"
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
                className="w-full rounded-xl border border-[var(--ed-border-strong)] bg-[var(--ed-input-bg)] px-3.5 py-2.5 text-sm text-[var(--ed-ink)] placeholder:text-[var(--ed-ink-3)] focus:border-[var(--ed-accent)] focus:bg-[var(--ed-input-focus-bg)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="contact-email"
                className="block text-xs font-medium text-[var(--ed-ink-2)] mb-1.5"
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
                className="w-full rounded-xl border border-[var(--ed-border-strong)] bg-[var(--ed-input-bg)] px-3.5 py-2.5 text-sm text-[var(--ed-ink)] placeholder:text-[var(--ed-ink-3)] focus:border-[var(--ed-accent)] focus:bg-[var(--ed-input-focus-bg)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="block text-xs font-medium text-[var(--ed-ink-2)] mb-1.5"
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
              className="w-full rounded-xl border border-[var(--ed-border-strong)] bg-[var(--ed-input-bg)] px-3.5 py-2.5 text-sm text-[var(--ed-ink)] placeholder:text-[var(--ed-ink-3)] focus:border-[var(--ed-accent)] focus:bg-[var(--ed-input-focus-bg)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="submit"
              disabled={sending}
              className="editorial-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold hover:-translate-y-0.5 disabled:opacity-50 cursor-pointer"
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
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ed-ink-2)] hover:text-[var(--ed-ink)] transition"
              >
                <Mail className="w-3.5 h-3.5" /> Or email directly via mail client
              </a>
            )}
          </div>
        </motion.form>
      </div>
    </section>
  );
}
