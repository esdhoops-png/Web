"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/motion";

/** Decorative follower. The native cursor stays visible and fully functional. */
export default function Cursor() {
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ring.current;
    if (!el || !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const x = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" });
    const y = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" });

    const move = (e: PointerEvent) => {
      x(e.clientX);
      y(e.clientY);
      el.classList.add("is-on");
      const target = (e.target as Element | null)?.closest<HTMLElement>("[data-cursor], a, button");
      const text = target?.dataset.cursor ?? "";
      el.classList.toggle("is-hover", !!target && !text);
      el.classList.toggle("is-label", !!text);
      if (label.current && text) label.current.textContent = text;
    };
    const out = () => el.classList.remove("is-on");
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", out);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", out);
    };
  }, []);

  return (
    <div ref={ring} className="cursor" aria-hidden="true">
      <div className="cursor-ring">
        <span ref={label} />
      </div>
    </div>
  );
}
