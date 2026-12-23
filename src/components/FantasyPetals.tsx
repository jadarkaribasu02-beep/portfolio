"use client";

interface PetalSpec {
  left: string;
  size: number;
  duration: string;
  delay: string;
  variant: "a" | "b" | "c";
  color: string;
  desktopOnly?: boolean;
}

const PETALS: PetalSpec[] = [
  { left: "6%", size: 12, duration: "19s", delay: "-4s", variant: "a", color: "#f9a8d4" },
  { left: "16%", size: 9, duration: "22s", delay: "-11s", variant: "c", color: "#fbcfe8", desktopOnly: true },
  { left: "26%", size: 14, duration: "18s", delay: "-7s", variant: "b", color: "#f472b6" },
  { left: "38%", size: 10, duration: "24s", delay: "-14s", variant: "a", color: "#fde2ef", desktopOnly: true },
  { left: "49%", size: 13, duration: "20s", delay: "-2s", variant: "c", color: "#f9a8d4" },
  { left: "61%", size: 9, duration: "23s", delay: "-9s", variant: "b", color: "#fbcfe8", desktopOnly: true },
  { left: "73%", size: 15, duration: "17s", delay: "-12s", variant: "a", color: "#f472b6" },
  { left: "84%", size: 11, duration: "21s", delay: "-5s", variant: "b", color: "#fed7aa", desktopOnly: true },
  { left: "92%", size: 12, duration: "20s", delay: "-16s", variant: "c", color: "#f9a8d4" },
  { left: "31%", size: 8, duration: "25s", delay: "-18s", variant: "a", color: "#fce7f3", desktopOnly: true },
];

export function FantasyPetals() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[2] overflow-hidden motion-reduce:hidden"
    >
      {PETALS.map((petal, idx) => (
        <span
          key={idx}
          className={`absolute -top-6 ${
            petal.variant === "a"
              ? "animate-petal-a"
              : petal.variant === "b"
                ? "animate-petal-b"
                : "animate-petal-c"
          } ${petal.desktopOnly ? "hidden md:block" : "block"}`}
          style={{
            left: petal.left,
            width: `${petal.size}px`,
            height: `${Math.round(petal.size * 0.62)}px`,
            ["--petal-duration" as string]: petal.duration,
            ["--petal-delay" as string]: petal.delay,
          }}
        >
          <span
            className="block h-full w-full shadow-[0_0_8px_rgba(255,190,220,0.55)]"
            style={{
              background: `radial-gradient(circle at 30% 30%, #ffffff 0%, ${petal.color} 55%, rgba(244, 114, 182, 0.5) 100%)`,
              borderRadius: "68% 32% 62% 38% / 58% 42% 58% 42%",
              filter: "blur(0.2px)",
            }}
          />
        </span>
      ))}
    </div>
  );
}
