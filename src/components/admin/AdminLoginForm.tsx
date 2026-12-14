"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Database,
  HardDrive,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { SetupDiagnostics } from "@/types/cms";

export function AdminLoginForm({ diagnostics }: { diagnostics: SetupDiagnostics }) {
  const router = useRouter();
  const [email, setEmail] = useState(diagnostics.adminEmailRestriction ?? "");
  const [password, setPassword] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isBootstrap =
    diagnostics.envConfigured &&
    diagnostics.databaseReady &&
    !diagnostics.hasAdmin &&
    diagnostics.serviceRoleConfigured;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isBootstrap) {
        const res = await fetch("/api/admin/setup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: email.trim(),
            password,
            ownerName: ownerName.trim(),
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.error || "Failed to initialize admin account.");
        }
        router.push("/admin");
        router.refresh();
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInErr) {
        throw new Error(signInErr.message);
      }

      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#faf8f5] px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 hover:text-neutral-900"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Public Portfolio
        </Link>

        <div className="rounded-3xl border border-[#e7e2d8] bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
              {isBootstrap ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </span>
            <div>
              <h1 className="text-xl font-semibold text-neutral-900">
                {isBootstrap ? "Create Admin Account" : "Admin Studio Sign In"}
              </h1>
              <p className="text-xs text-neutral-500">
                {isBootstrap
                  ? "First-time setup — lock your CMS to your authorized account"
                  : "Manage photos, videos, albums, and project media"}
              </p>
            </div>
          </div>

          {/* Live Environment & Database Diagnostics when setup steps remain */}
          {(!diagnostics.envConfigured ||
            !diagnostics.databaseReady ||
            (!diagnostics.hasAdmin && !diagnostics.serviceRoleConfigured)) && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-3 text-xs text-amber-950">
              <p className="font-semibold flex items-center gap-1.5">
                <Database className="w-4 h-4 text-amber-600" />
                {!diagnostics.envConfigured || !diagnostics.databaseReady
                  ? "Connect Supabase to Activate CMS"
                  : "One Step Left: Add Secret Key for 1-Click Admin Setup"}
              </p>
              <ul className="space-y-1.5 font-mono-meta">
                <li className="flex items-center gap-2">
                  {diagnostics.envConfigured ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  )}
                  <span>.env.local Supabase URL & Publishable Key</span>
                </li>
                <li className="flex items-center gap-2">
                  {diagnostics.serviceRoleConfigured ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <KeyRound className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  )}
                  <span>SUPABASE_SERVICE_ROLE_KEY (for 1-click admin setup)</span>
                </li>
                <li className="flex items-center gap-2">
                  {diagnostics.databaseReady ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  )}
                  <span>Supabase PostgreSQL Schema</span>
                </li>
                <li className="flex items-center gap-2">
                  {diagnostics.storageReady ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <HardDrive className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  )}
                  <span>Storage bucket &ldquo;portfolio-media&rdquo;</span>
                </li>
              </ul>
              {!diagnostics.databaseReady && diagnostics.missingTables.length > 0 && (
                <p className="text-[11px] text-amber-900">
                  Missing tables: {diagnostics.missingTables.join(", ")}
                </p>
              )}
              {diagnostics.envConfigured &&
                diagnostics.databaseReady &&
                !diagnostics.serviceRoleConfigured &&
                !diagnostics.hasAdmin && (
                  <p className="text-[11px] text-amber-900 leading-relaxed">
                    Paste your Secret key (<code className="font-mono-meta">sb_secret_...</code>) from
                    Supabase Dashboard → Settings → API Keys into{" "}
                    <code className="font-mono-meta">.env.local</code> as{" "}
                    <code className="font-mono-meta">SUPABASE_SERVICE_ROLE_KEY</code>, restart the dev
                    server, and reload this page to create your admin account.
                  </p>
                )}
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isBootstrap && (
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Your Name (Shown on Portfolio)
                </label>
                <input
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full rounded-xl border border-[#dfd9cd] px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[#dfd9cd] px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-xl border border-[#dfd9cd] px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !diagnostics.envConfigured || !diagnostics.databaseReady}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition shadow-xs"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {isBootstrap ? "Create Admin Account & Enter Studio" : "Sign In to Admin Studio"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
