"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  tone: "gold" | "white" | "blush";
}

export function HeroParticles() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motionQuery.matches) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles: Particle[] = [];
    let animFrame = 0;
    let isVisible = true;
    let lastDraw = 0;

    const createParticles = (w: number, h: number): Particle[] => {
      if (w < 640) return [];
      const count = w < 1024 ? 14 : 26;
      const tones: Particle["tone"][] = ["gold", "white", "blush"];

      return Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.2,
        vy: -0.06 - Math.random() * 0.16,
        radius: 0.9 + Math.random() * 1.4,
        alpha: 0.28 + Math.random() * 0.36,
        tone: tones[idx % tones.length],
      }));
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      particles = createParticles(width, height);
    };

    resize();

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    observer.observe(canvas);

    const handleResize = () => resize();
    window.addEventListener("resize", handleResize);

    const drawFrame = (timestamp: number) => {
      animFrame = window.requestAnimationFrame(drawFrame);

      if (!isVisible || document.hidden || particles.length === 0) return;
      // Cap at ~35fps for minimal CPU/battery overhead
      if (timestamp - lastDraw < 28) return;
      lastDraw = timestamp;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < -12) p.x = width + 12;
        if (p.x > width + 12) p.x = -12;
        if (p.y < -12) p.y = height + 12;
        if (p.y > height + 12) p.y = -12;

        ctx.beginPath();
        if (p.tone === "gold") {
          ctx.fillStyle = `rgba(255, 224, 122, ${p.alpha.toFixed(3)})`;
          ctx.shadowColor = "rgba(255, 214, 102, 0.7)";
          ctx.shadowBlur = 7;
        } else if (p.tone === "white") {
          ctx.fillStyle = `rgba(255, 255, 255, ${(p.alpha * 0.92).toFixed(3)})`;
          ctx.shadowColor = "rgba(255, 255, 255, 0.55)";
          ctx.shadowBlur = 5;
        } else {
          ctx.fillStyle = `rgba(255, 200, 228, ${(p.alpha * 0.85).toFixed(3)})`;
          ctx.shadowColor = "rgba(249, 168, 212, 0.5)";
          ctx.shadowBlur = 5;
        }
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    };

    animFrame = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(animFrame);
      window.removeEventListener("resize", handleResize);
      observer.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[1] hidden sm:block h-full w-full"
    />
  );
}
