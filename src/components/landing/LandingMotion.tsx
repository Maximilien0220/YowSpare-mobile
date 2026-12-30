"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from "react";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** 0 while the hero sits at the top of the page, 1 once it has been scrolled ~70% of a viewport. */
export const heroProgress = (rect: DOMRect, viewportHeight: number) => clamp(-rect.top / (viewportHeight * 0.7) + 0.08);

/** 0 when the element enters from the bottom, 1 when its centre reaches the centre of the viewport. */
export const centerProgress = (rect: DOMRect, viewportHeight: number) =>
  clamp((viewportHeight - rect.top) / (viewportHeight * 0.5 + rect.height * 0.5));

/**
 * Writes a scroll-driven value between 0 and 1 to a CSS custom property on the element,
 * without re-rendering React. Reduced-motion users get the final state immediately.
 */
export function useScrollVar(
  ref: RefObject<HTMLElement | null>,
  name: string,
  compute: (rect: DOMRect, viewportHeight: number) => number,
) {
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    if (prefersReducedMotion()) {
      element.style.setProperty(name, "1");
      return;
    }

    let frame = 0;
    const update = () => {
      frame = 0;
      element.style.setProperty(name, compute(element.getBoundingClientRect(), window.innerHeight).toFixed(4));
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [ref, name, compute]);
}

/** Pointer-driven tilt exposed as --tilt-x / --tilt-y (degrees). Only for fine pointers. */
export function useTilt(ref: RefObject<HTMLElement | null>, maxDegrees = 6) {
  useEffect(() => {
    const element = ref.current;
    if (!element || prefersReducedMotion() || !window.matchMedia("(pointer: fine)").matches) return;

    let frame = 0;
    let tiltX = 0;
    let tiltY = 0;
    const apply = () => {
      frame = 0;
      element.style.setProperty("--tilt-x", `${tiltX.toFixed(2)}deg`);
      element.style.setProperty("--tilt-y", `${tiltY.toFixed(2)}deg`);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(apply);
    };
    const handleMove = (event: PointerEvent) => {
      const bounds = element.getBoundingClientRect();
      tiltX = ((event.clientX - bounds.left) / bounds.width - 0.5) * maxDegrees * 2;
      tiltY = -((event.clientY - bounds.top) / bounds.height - 0.5) * maxDegrees * 2;
      schedule();
    };
    const handleLeave = () => {
      tiltX = 0;
      tiltY = 0;
      schedule();
    };

    element.addEventListener("pointermove", handleMove);
    element.addEventListener("pointerleave", handleLeave);
    return () => {
      element.removeEventListener("pointermove", handleMove);
      element.removeEventListener("pointerleave", handleLeave);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [ref, maxDegrees]);
}

/** Flips content up in 3D the first time it scrolls into view. */
export function Reveal3D({
  children,
  className = "",
  delay = 0,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "li";
}) {
  const ref = useRef<HTMLDivElement & HTMLLIElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    // Toggled on the DOM node directly so revealing never re-renders the subtree.
    const reveal = () => element.setAttribute("data-visible", "true");
    if (typeof IntersectionObserver === "undefined") {
      reveal();
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          reveal();
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      data-visible="false"
      style={{ "--delay": `${delay}ms` } as CSSProperties}
      className={`landing-reveal ${className}`}
    >
      {children}
    </Tag>
  );
}
