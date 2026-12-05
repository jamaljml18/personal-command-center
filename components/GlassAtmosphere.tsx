"use client";

import { useEffect } from "react";

const ILLUMINATED_SELECTOR = ".liquid-glass-interactive, .radar-category";

export default function GlassAtmosphere() {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let frame = 0;
    let illuminated: HTMLElement | null = null;

    const clear = () => {
      cancelAnimationFrame(frame);
      illuminated?.removeAttribute("data-illuminated");
      illuminated = null;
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
      }
      if (!card) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const bounds = card.getBoundingClientRect();
        card.style.setProperty("--glass-x", `${event.clientX - bounds.left}px`);
        card.style.setProperty("--glass-y", `${event.clientY - bounds.top}px`);
        card.setAttribute("data-illuminated", "");
      });
    };

    const leave = (event: PointerEvent) => {
      if (!event.relatedTarget) clear();
    };

    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", leave);
    window.addEventListener("blur", clear);
    motion.addEventListener("change", clear);
    finePointer.addEventListener("change", clear);

    return () => {
      clear();
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", leave);
      window.removeEventListener("blur", clear);
      motion.removeEventListener("change", clear);
      finePointer.removeEventListener("change", clear);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="ambient-orb-blue absolute -left-24 -top-28 h-[30rem] w-[30rem] rounded-full blur-3xl" />
      <div className="ambient-orb-indigo absolute -right-28 top-1/4 h-[34rem] w-[34rem] rounded-full blur-3xl" />
      <div className="ambient-orb-teal absolute -bottom-28 left-1/3 h-[28rem] w-[28rem] rounded-full blur-3xl" />
      <div className="ambient-orb-rose absolute bottom-1/4 -left-20 h-[22rem] w-[22rem] rounded-full blur-3xl" />
      <div className="ambient-halo" />
    </div>
  );
}
