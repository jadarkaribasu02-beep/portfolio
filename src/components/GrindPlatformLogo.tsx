import { Code2 } from "lucide-react";
import type { GrindPlatformKey } from "@/types/cms";

export function GrindPlatformLogo({
  platform,
  className = "h-6 w-6",
}: {
  platform: GrindPlatformKey;
  className?: string;
}) {
  if (platform === "geeksforgeeks") {
    return (
      <svg aria-hidden="true" viewBox="0 0 48 26" className="h-5 w-10" fill="none">
        <path
          d="M23.95 13H12.9a6.85 6.85 0 1 1 2.2-5.05l2.7-2.7A10.7 10.7 0 1 0 21.8 17H24v-4h-.05Z"
          style={{ fill: "var(--ed-gfg)" }}
        />
        <path
          d="M24.05 13H35.1a6.85 6.85 0 1 0-2.2-5.05l-2.7-2.7A10.7 10.7 0 1 1 26.2 17H24v-4h.05Z"
          style={{ fill: "var(--ed-gfg)" }}
        />
      </svg>
    );
  }

  if (platform === "leetcode") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none">
        <path
          d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0z"
          style={{ fill: "var(--ed-lc-dark)" }}
        />
        <path
          d="M10.615 12.816a1.384 1.384 0 0 0 0 2.768h9.727a1.384 1.384 0 0 0 0-2.768h-9.727z"
          style={{ fill: "var(--ed-lc-gold)" }}
        />
      </svg>
    );
  }

  if (platform === "codeforces") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" className={className} fill="none">
        <rect x="2" y="9" width="5.2" height="12" rx="1.6" fill="#F4C10F" />
        <rect x="9.4" y="3" width="5.2" height="18" rx="1.6" fill="#1F8ACB" />
        <rect x="16.8" y="12" width="5.2" height="9" rx="1.6" fill="#D94B4B" />
      </svg>
    );
  }

  return <Code2 className={`${className} text-[var(--ed-accent)]`} />;
}
