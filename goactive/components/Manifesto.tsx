"use client";

import { useEffect, useRef } from "react";
import { gsap, headerTone, MQ, pageTone, TONE } from "@/lib/motion";

const LINES = [
  { text: "No se trata solo de recuperarte.", accent: false },
  { text: "Se trata de volver a moverte.", accent: true },
];

export default function Manifesto() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia(root);
    mm.add("all", () => {
      pageTone(root.current!, TONE.bone, TONE.ink);
    });
    mm.add(MQ.motion, () => {
      // Each word lights up as the scroll reaches it.
      gsap.fromTo(
        ".mf-word",
        { opacity: 0.1 },
        {
          opacity: 1,
          ease: "none",
          stagger: 0.5,
          duration: 1,
          scrollTrigger: { trigger: root.current, start: "top top", end: "+=140%", pin: true, scrub: true },
        },
      );
    });
    mm.add("all", () => {
      headerTone(root.current!, "light");
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="manifesto" aria-label="Manifiesto">
      <p className="eyebrow">Manifiesto</p>
      <blockquote>
        {LINES.map((line) => (
          <p key={line.text} className={line.accent ? "is-accent" : ""}>
            {line.text.split(" ").map((w, i) => (
              <span key={i} className="mf-word">
                {w}{" "}
              </span>
            ))}
          </p>
        ))}
      </blockquote>
    </section>
  );
}
