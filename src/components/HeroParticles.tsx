"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  tone: "emerald" | "mint" | "neutral";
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
      // Keep mobile ultra-lightweight or skip density on narrow screens
      if (w < 640) return [];
      const count = w < 1024 ? 11 : 18;
      const tones: Particle["tone"][] = ["emerald", "mint", "neutral"];

      return Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.24,
        vy: (Math.random() - 0.5) * 0.2,
        radius: 1.0 + Math.random() * 1.15,
        alpha: 0.12 + Math.random() * 0.14,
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

        // Subtle connecting hairline between close pairs
        for (let j = i + 1; j < particles.length; j += 1) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 118) {
            const lineAlpha = (1 - dist / 118) * 0.075;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(16, 185, 129, ${lineAlpha.toFixed(3)})`;
            ctx.lineWidth = 0.8;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        ctx.beginPath();
        if (p.tone === "emerald") {
          ctx.fillStyle = `rgba(5, 150, 105, ${p.alpha.toFixed(3)})`;
        } else if (p.tone === "mint") {
          ctx.fillStyle = `rgba(52, 211, 153, ${p.alpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = `rgba(148, 142, 132, ${(p.alpha * 0.78).toFixed(3)})`;
        }
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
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
      className="pointer-events-none absolute inset-0 z-0 hidden sm:block h-full w-full"
    />
  );
}
