"use client";

import { useEffect, useRef } from "react";
import Marquee from "./Marquee";
import { asset, STEPS } from "@/lib/site";
import { gsap, headerTone, MQ, pageTone, TONE } from "@/lib/motion";

// One distinct reveal per step: [from, to]
const REVEALS: [string, string][] = [
  ["inset(0% 0% 0% 0%)", "inset(0% 0% 0% 0%)"],
  ["inset(100% 0% 0% 0%)", "inset(0% 0% 0% 0%)"],
  ["circle(0% at 50% 55%)", "circle(85% at 50% 55%)"],
  ["polygon(0% 0%, 0% 0%, -30% 100%, -30% 100%)", "polygon(0% 0%, 130% 0%, 100% 100%, -30% 100%)"],
];

export default function Method() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia(root);
    mm.add("all", () => {
      pageTone(root.current!, TONE.ink, TONE.metal);
    });

    // Desktop: pinned stage, the timeline advances with the scroll.
    mm.add(MQ.desktop, () => {
      const steps = gsap.utils.toArray<HTMLElement>(".me-copy");
      const media = gsap.utils.toArray<HTMLElement>(".me-media");
      stage.current!.classList.add("is-pinned");
      gsap.set(steps.slice(1), { opacity: 0.22 });

      const tl = gsap.timeline({
        defaults: { ease: "power2.inOut", duration: 1 },
        scrollTrigger: { trigger: stage.current, start: "top top", end: "+=320%", pin: true, scrub: true },
      });
      tl.fromTo(".me-line i", { scaleY: 0.25 }, { scaleY: 1, ease: "none", duration: steps.length - 1 }, 0);
      steps.forEach((step, i) => {
        if (i === 0) return;
        const at = i - 1;
        tl.fromTo(media[i], { clipPath: REVEALS[i][0] }, { clipPath: REVEALS[i][1] }, at)
          .fromTo(media[i].querySelector("img"), { scale: 1.35 }, { scale: 1 }, at)
          .to(media[i - 1].querySelector("img"), { scale: 1.12, duration: 1 }, at)
          .to(".me-count-roll", { yPercent: -25 * i, duration: 0.7 }, at)
          .to(steps[i - 1], { opacity: 0.22, duration: 0.5 }, at)
          .to(step, { opacity: 1, duration: 0.5 }, at + 0.3);
      });
      tl.to({}, { duration: 0.35 });

      return () => stage.current?.classList.remove("is-pinned");
    });

    // Touch / narrow: each step reveals as it arrives.
    mm.add(MQ.mobile, () => {
      gsap.utils.toArray<HTMLElement>(".me-step").forEach((step, i) => {
        const media = step.querySelector(".me-media");
        gsap.fromTo(media, { clipPath: i === 0 ? "inset(100% 0% 0% 0%)" : REVEALS[i][0] }, { clipPath: REVEALS[i][1], ease: "power2.out", scrollTrigger: { trigger: step, start: "top 88%", end: "top 35%", scrub: true } });
        gsap.fromTo(step.querySelector("img"), { scale: 1.3 }, { scale: 1, ease: "none", scrollTrigger: { trigger: step, start: "top bottom", end: "bottom top", scrub: true } });
      });
    });

    mm.add("all", () => {
      headerTone(root.current!, "dark");
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} id="metodo" className="method" aria-labelledby="me-title">
      <Marquee />
      <div ref={stage} className="me-stage">
        <header className="me-head">
          <p className="eyebrow">Metodología</p>
          <h2 id="me-title">Cuatro pasos, un objetivo: que vuelvas a moverte.</h2>
        </header>

        <div className="me-count" aria-hidden="true">
          <div className="me-count-roll">
            {STEPS.map((s) => (
              <span key={s.n}>{s.n}</span>
            ))}
          </div>
        </div>

        <div className="me-line" aria-hidden="true">
          <i />
        </div>

        <ol className="me-steps">
          {STEPS.map((s) => (
            <li key={s.n} className="me-step">
              <div className="me-media">
                <img src={asset(s.img)} alt={s.alt} loading="lazy" />
              </div>
              <div className="me-copy">
                <p className="me-n">{s.n}</p>
                <h3>{s.title}.</h3>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
