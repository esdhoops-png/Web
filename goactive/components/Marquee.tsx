"use client";

import { useEffect, useRef } from "react";
import Logo from "./Logo";
import { gsap, MQ } from "@/lib/motion";

const WORDS = ["Movimiento", "Recuperación", "Rendimiento", "Prevención"];

export default function Marquee() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia(root);
    mm.add(MQ.motion, () => {
      // The loop runs on its own; scroll adds a counter-drift so it reacts to the user.
      gsap.fromTo(".mq-drift", { xPercent: 0 }, { xPercent: -12, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true } });
    });
    return () => mm.revert();
  }, []);

  const row = (hidden: boolean) => (
    <div className="mq-row" aria-hidden={hidden}>
      {WORDS.map((w) => (
        <span key={w}>
          {w}
          <Logo disc={false} className="mq-mark" />
        </span>
      ))}
    </div>
  );

  return (
    <div ref={root} className="marquee" aria-hidden="true">
      <div className="mq-drift">
        <div className="mq-loop">
          {row(false)}
          {row(true)}
        </div>
      </div>
    </div>
  );
}
