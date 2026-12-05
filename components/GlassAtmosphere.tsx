"use client";

import { useEffect } from "react";

const ILLUMINATED_SELECTOR = ".liquid-glass-interactive, .radar-category";

export default function GlassAtmosphere() {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let frame = 0;
    let illuminated: HTMLElement | null = null;
    let cachedRect: DOMRect | null = null;

    const clear = () => {
      cancelAnimationFrame(frame);
      illuminated?.removeAttribute("data-illuminated");
      illuminated = null;
      cachedRect = null;
    };

    const invalidateRect = () => {
      cachedRect = null;
    };

    const move = (event: PointerEvent) => {
      if (motion.matches || !finePointer.matches || event.pointerType === "touch") return;
      const card =
        event.target instanceof Element
          ? event.target.closest<HTMLElement>(ILLUMINATED_SELECTOR)
          : null;
      if (card !== illuminated) {
        clear();
        illuminated = card;
        cachedRect = card ? card.getBoundingClientRect() : null;
      }
      if (!card) return;
      const clientX = event.clientX;
      const clientY = event.clientY;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!illuminated) return;
        const bounds = cachedRect ?? illuminated.getBoundingClientRect();
        cachedRect = bounds;
        illuminated.style.setProperty("--glass-x", `${clientX - bounds.left}px`);
        illuminated.style.setProperty("--glass-y", `${clientY - bounds.top}px`);
        illuminated.setAttribute("data-illuminated", "");
      });
    };

    const leave = (event: PointerEvent) => {
      if (!event.relatedTarget) clear();
    };

    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", leave);
    window.addEventListener("scroll", invalidateRect, { passive: true });
    window.addEventListener("resize", invalidateRect, { passive: true });
    window.addEventListener("blur", clear);
    motion.addEventListener("change", clear);
    finePointer.addEventListener("change", clear);

    return () => {
      clear();
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", leave);
      window.removeEventListener("scroll", invalidateRect);
      window.removeEventListener("resize", invalidateRect);
      window.removeEventListener("blur", clear);
      motion.removeEventListener("change", clear);
      finePointer.removeEventListener("change", clear);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="ambient-orb-blue absolute -left-24 -top-28 h-[34rem] w-[34rem] rounded-full" />
      <div className="ambient-orb-indigo absolute -right-28 top-1/4 h-[38rem] w-[38rem] rounded-full" />
      <div className="ambient-orb-teal absolute -bottom-28 left-1/3 h-[32rem] w-[32rem] rounded-full" />
      <div className="ambient-orb-rose absolute bottom-1/4 -left-20 h-[26rem] w-[26rem] rounded-full" />
      <div className="ambient-halo" />
    </div>
  );
}
