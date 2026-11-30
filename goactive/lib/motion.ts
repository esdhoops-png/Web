"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
}

export { gsap, ScrollTrigger };

/** Media queries shared by every section so they all agree on which experience to run. */
export const MQ = {
  motion: "(prefers-reduced-motion: no-preference)",
  desktop: "(prefers-reduced-motion: no-preference) and (min-width: 1024px)",
  mobile: "(prefers-reduced-motion: no-preference) and (max-width: 1023.98px)",
} as const;

let lenis: Lenis | null = null;
export const setLenis = (instance: Lenis | null) => {
  lenis = instance;
};
export const getLenis = () => lenis;

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  // Pinned sections sit inside a pin-spacer: its top is the real scroll position.
  const target = el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el;
  const y = id === "inicio" ? 0 : target.getBoundingClientRect().top + window.scrollY;
  if (lenis) lenis.scrollTo(y, { duration: 1.6 });
  else window.scrollTo({ top: y, behavior: "auto" });
}

/** Header text colour: "dark" ink over light backgrounds, "light" over dark ones. */
export function setHeaderTone(tone: "dark" | "light") {
  document.documentElement.dataset.header = tone;
}

/** Keeps the header tone in sync while `trigger` sits under the header. */
export function headerTone(el: Element, tone: "dark" | "light") {
  // Call after the section's pin exists: the pin-spacer spans the whole pinned distance.
  const trigger = el.parentElement?.classList.contains("pin-spacer") ? el.parentElement : el;
  return ScrollTrigger.create({
    trigger,
    start: "top 48px",
    end: "bottom 48px",
    onToggle: (self) => self.isActive && setHeaderTone(tone),
  });
}

type Tone = [string, string];
type Stop = { st: ScrollTrigger; bg: (t: number) => string; fg: (t: number) => string; from: Tone };
let stops: Stop[] = [];

// One owner for the page colour: the furthest stop the scroll has reached decides it.
function applyTone() {
  const page = document.getElementById("page");
  if (!page) return;
  const live = ScrollTrigger.getAll();
  stops = stops.filter((s) => live.includes(s.st));
  if (!stops.length) return;
  let bg = stops[0].from[0];
  let fg = stops[0].from[1];
  for (const s of stops) {
    if (s.st.progress > 0) {
      bg = s.bg(s.st.progress);
      fg = s.fg(s.st.progress);
    }
  }
  page.style.backgroundColor = bg;
  page.style.color = fg;
}

/** Page background / text colour change, tied to the scroll, as `trigger` enters the viewport. */
export function pageTone(trigger: Element, from: Tone, to: Tone, start = "top 85%", end = "top 30%") {
  const st = ScrollTrigger.create({ trigger, start, end, onUpdate: applyTone, onRefresh: applyTone });
  stops.push({ st, from, bg: gsap.utils.interpolate(from[0], to[0]), fg: gsap.utils.interpolate(from[1], to[1]) });
  return st;
}

export const TONE: Record<"ink" | "bone" | "metal" | "blue", Tone> = {
  ink: ["#080808", "#ffffff"],
  bone: ["#f4f4f4", "#080808"],
  metal: ["#d9dbde", "#080808"],
  blue: ["#287fc2", "#ffffff"],
};
