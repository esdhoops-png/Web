"use client";

import { useEffect, useRef, useState } from "react";
import { asset, ZONES } from "@/lib/site";
import { gsap, headerTone, MQ } from "@/lib/motion";

export default function Anatomy() {
  const root = useRef<HTMLElement>(null);
  const cam = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);

  useEffect(() => {
    const mm = gsap.matchMedia(root);
    mm.add(MQ.motion, () => {
      // The class must be on the element before ScrollTrigger measures it for the pin.
      root.current!.classList.add("is-pinned");
      setPinned(true);
      let last = 0;
      gsap.fromTo(
        ".an-progress i",
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: "none",
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: `+=${ZONES.length * 75}%`,
            pin: true,
            scrub: true,
            onUpdate: (self) => {
              const i = Math.min(ZONES.length - 1, Math.floor(self.progress * ZONES.length));
              if (i !== last) {
                last = i;
                setActive(i);
              }
            },
          },
        },
      );
      gsap.fromTo(".an-stage", { autoAlpha: 0, scale: 0.94 }, { autoAlpha: 1, scale: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top 70%", end: "top top", scrub: true } });
      return () => setPinned(false);
    });
    mm.add("all", () => {
      headerTone(root.current!, "light");
    });
    return () => mm.revert();
  }, []);

  // The "camera" travels to the active zone.
  useEffect(() => {
    if (!pinned || !cam.current) return;
    const y = ZONES[active].points[0][1];
    gsap.to(cam.current, { yPercent: (50 - y) * 0.42, scale: 1.22, duration: 1.1, ease: "power3.out", overwrite: true });
  }, [active, pinned]);

  const zone = ZONES[active];

  return (
    <section ref={root} id="anatomia" className={`anatomy ${pinned ? "is-pinned" : ""}`} aria-labelledby="an-title">
      <div className="an-grid" aria-hidden="true" />

      <header className="an-head">
        <p className="eyebrow">Anatomía & movimiento</p>
        <h2 id="an-title" className="sr-only">
          Zonas del cuerpo que tratamos
        </h2>
        <div className="an-detail" aria-live="polite">
          <p className="an-count">
            <span key={active} className="swap">
              0{active + 1}
            </span>
            <i>/ 0{ZONES.length}</i>
          </p>
          <p key={`n${active}`} className="an-name swap">
            {zone.name}
          </p>
          <p key={`t${active}`} className="an-text swap">
            {zone.text}
          </p>
        </div>
      </header>

      <div className="an-stage">
        <div ref={cam} className="an-cam">
          <div className="an-figure">
            <img src={asset("/img/body.webp")} alt="Figura humana de cuerpo entero sobre la que se señalan las zonas tratadas" width={554} height={1800} loading="lazy" />
            <img className="an-figure-glow" src={asset("/img/body-glow.webp")} alt="" width={554} height={1800} loading="lazy" />
            <div className="an-scan" style={{ top: `${zone.points[0][1]}%` }} aria-hidden="true" />
            {ZONES.map((z, zi) =>
              z.points.map(([x, y], pi) => (
                <span
                  key={`${z.name}${pi}`}
                  className={`an-dot ${zi === active ? "is-active" : ""} ${pi === 0 ? `has-tag tag-${z.side}` : ""}`}
                  style={{ left: `${x}%`, top: `${y}%` }}
                  aria-hidden="true"
                >
                  {pi === 0 ? (
                    <span className="an-tag">
                      <i />
                      <b>{z.name}</b>
                    </span>
                  ) : null}
                </span>
              )),
            )}
          </div>
        </div>
      </div>

      <ol className="an-list">
        {ZONES.map((z, i) => (
          <li key={z.name} className={i === active ? "is-active" : ""}>
            <span className="an-list-n">0{i + 1}</span>
            <span className="an-list-name">{z.name}</span>
            <span className="an-list-text">{z.text}</span>
          </li>
        ))}
      </ol>

      <div className="an-progress" aria-hidden="true">
        <i />
      </div>
    </section>
  );
}
