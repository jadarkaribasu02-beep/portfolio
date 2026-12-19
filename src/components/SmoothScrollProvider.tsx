"use client";

import { useEffect } from "react";
import Lenis from "lenis";

const SCROLL_OFFSET = -80;

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

export function SmoothScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let lenis: Lenis | null = null;

    const startLenis = () => {
      if (lenis || motionQuery.matches) return;

      lenis = new Lenis({
        autoRaf: true,
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: "vertical",
        gestureOrientation: "vertical",
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.2,
        anchors: {
          offset: SCROLL_OFFSET,
        },
        prevent: (node) =>
          Boolean(
            node.closest(
              '[data-lenis-prevent], [role="dialog"], [aria-modal="true"], textarea'
            )
          ),
      });

      window.__lenis = lenis;
    };

    const stopLenis = () => {
      if (!lenis) return;
      lenis.destroy();
      lenis = null;
      delete window.__lenis;
    };

    startLenis();

    const handlePreferenceChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        stopLenis();
      } else {
        startLenis();
      }
    };

    motionQuery.addEventListener("change", handlePreferenceChange);

    return () => {
      motionQuery.removeEventListener("change", handlePreferenceChange);
      stopLenis();
    };
  }, []);

  return <>{children}</>;
}

/** Scroll smoothly to an in-page section, honoring Lenis when active and reduced-motion settings. */
export function scrollToSectionElement(element: HTMLElement) {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lenis = window.__lenis;

  if (lenis && !prefersReduced) {
    lenis.scrollTo(element, {
      offset: SCROLL_OFFSET,
      duration: 1.0,
    });
    return;
  }

  element.scrollIntoView({
    behavior: prefersReduced ? "auto" : "smooth",
    block: "start",
  });
}
