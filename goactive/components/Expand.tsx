"use client";

import { useEffect, useRef } from "react";
import { asset } from "@/lib/site";
import { gsap, headerTone, MQ, pageTone, TONE } from "@/lib/motion";

const WORDS = ["Vuelve", "a", "ser", "tú."];

export default function Expand() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia(root);
    mm.add(MQ.motion, () => {
      const small = window.innerWidth < 1024;
      const from = small ? "inset(34% 24% 34% 24% round 14px)" : "inset(30% 36% 30% 36% round 18px)";
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: { trigger: root.current, start: "top top", end: "+=170%", pin: true, scrub: true },
      });
      // The small frame opens until the photograph fills the screen.
      tl.fromTo(".ex-frame", { clipPath: from }, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: 1, ease: "power1.inOut" }, 0)
        .fromTo(".ex-frame img", { scale: 1.5 }, { scale: 1, duration: 1.25 }, 0)
        .to(".ex-note", { autoAlpha: 0, duration: 0.25 }, 0.05)
        .fromTo(".ex-shade", { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0.6)
        .fromTo(".ex-word-in", { yPercent: 115 }, { yPercent: 0, duration: 0.4, stagger: 0.07, ease: "power3.out" }, 0.72);
    });
    mm.add("all", () => {
      const spacer = root.current!.parentElement;
      const pinned = !!spacer?.classList.contains("pin-spacer");
      pageTone(pinned ? spacer! : root.current!, TONE.metal, TONE.ink, pinned ? "top 20%" : "top 85%", pinned ? "top -90%" : "top 30%");
      headerTone(root.current!, "light");
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} className="expand" aria-label="Vuelve a ser tú">
      <p className="ex-note ex-note-l" aria-hidden="true">
        Movimiento
      </p>
      <p className="ex-note ex-note-r" aria-hidden="true">
        Sigue bajando
      </p>
      <div className="ex-frame">
        <img src={asset("/img/move.webp")} alt="Siluetas de tres personas corriendo al amanecer" loading="lazy" />
        <div className="ex-shade" aria-hidden="true" />
      </div>
      <h2 className="ex-title">
        {WORDS.map((w) => (
          <span key={w} className="ex-word">
            <span className="ex-word-in">{w}</span>
          </span>
        ))}
      </h2>
    </section>
  );
}
