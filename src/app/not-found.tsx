import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#faf8f5] px-4 text-center">
      <p className="text-xs font-mono-meta uppercase tracking-widest text-neutral-500">
        404 — Not Found
      </p>
      <h1 className="font-display text-4xl sm:text-5xl text-neutral-900 mt-2">
        Page Not Found
      </h1>
      <p className="mt-2 text-sm text-neutral-600 max-w-md">
        The requested page, album, or project could not be found or is currently unpublished.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center rounded-full bg-neutral-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 transition"
      >
        Return to Portfolio
      </Link>
    </div>
  );
}
