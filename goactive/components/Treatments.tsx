"use client";

import { useEffect, useRef } from "react";
import { ArrowRight } from "lucide-react";
import { asset, TREATMENTS } from "@/lib/site";
import { gsap, headerTone, MQ, pageTone, TONE } from "@/lib/motion";

export default function Treatments() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia(root);

    mm.add("all", () => {
      pageTone(root.current!, TONE.ink, TONE.bone);
    });

    // Desktop: vertical scroll drives a horizontal track.
    mm.add(MQ.desktop, () => {
      const el = track.current!;
      const dist = () => el.scrollWidth - window.innerWidth;
      const travel = gsap.to(el, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: { trigger: root.current, start: "top top", end: () => `+=${dist()}`, pin: true, scrub: true, invalidateOnRefresh: true },
      });
      gsap.fromTo(".tr-bar i", { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: () => `+=${dist()}`, scrub: true } });

      gsap.utils.toArray<HTMLElement>(".tr-card").forEach((card) => {
        const st = { trigger: card, containerAnimation: travel, scrub: true };
        gsap.fromTo(card.querySelector(".tr-media"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.out", scrollTrigger: { ...st, start: "left 92%", end: "left 45%" } });
        gsap.fromTo(card.querySelector(".tr-media img"), { xPercent: -9 }, { xPercent: 9, ease: "none", scrollTrigger: { ...st, start: "left right", end: "right left" } });
        gsap.fromTo(card.querySelector(".tr-n"), { xPercent: 10 }, { xPercent: -10, ease: "none", scrollTrigger: { ...st, start: "left right", end: "right left" } });
      });
    });

    // Touch / narrow: a vertical sequence, same reveal language.
    mm.add(MQ.mobile, () => {
      gsap.utils.toArray<HTMLElement>(".tr-card").forEach((card) => {
        gsap.fromTo(card.querySelector(".tr-media"), { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.out", scrollTrigger: { trigger: card, start: "top 92%", end: "top 45%", scrub: true } });
        gsap.fromTo(card.querySelector(".tr-media img"), { yPercent: -7 }, { yPercent: 7, ease: "none", scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: true } });
      });
    });

    mm.add("all", () => {
      headerTone(root.current!, "dark");
    });

    return () => mm.revert();
  }, []);

  return (
    <section ref={root} id="tratamientos" className="treatments" aria-labelledby="tr-title">
      <div ref={track} className="tr-track">
        <header className="tr-intro">
          <p className="eyebrow">Tratamientos</p>
          <h2 id="tr-title">
            Cada cuerpo
            <br />
            pide su camino.
          </h2>
          <p className="tr-hint">
            Sigue bajando <ArrowRight size={16} aria-hidden="true" />
          </p>
        </header>

        {TREATMENTS.map((t, i) => (
          <article key={t.n} className={`tr-card ${i % 2 ? "is-alt" : ""}`} data-cursor="Mover">
            <p className="tr-n" aria-hidden="true">
              {t.n}
            </p>
            <div className="tr-media">
              <img src={asset(t.img)} alt={t.alt} loading="lazy" />
            </div>
            <div className="tr-copy">
              <p className="tr-index">{t.n} — 05</p>
              <h3>{t.title}</h3>
              <p>{t.text}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="tr-bar" aria-hidden="true">
        <i />
      </div>
    </section>
  );
}
