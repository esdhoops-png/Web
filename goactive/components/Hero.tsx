"use client";

import { useEffect, useRef } from "react";
import { ArrowRight, ArrowDown, MapPin } from "lucide-react";
import Logo from "./Logo";
import Magnetic from "./Magnetic";
import Roll from "./Roll";
import { asset, SITE } from "@/lib/site";
import { gsap, MQ, scrollToId, setHeaderTone } from "@/lib/motion";

const LINES = ["El movimiento", "lo cambia", "todo."];

export default function Hero() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia(root);
    setHeaderTone("dark");

    mm.add(MQ.motion, () => {
      // 1 — Entrance. Animates the inner wrappers so it never fights the scroll timeline below.
      const header = document.querySelector(".site-header");
      const intro = gsap.timeline({ defaults: { ease: "expo.out" } });
      intro
        .fromTo(".intro-logo", { scale: 0.7, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.55 })
        .to(".intro-logo", { scale: 0.85, autoAlpha: 0, duration: 0.3, ease: "power2.in" }, "+=0.2")
        .to(".intro-veil", { clipPath: "inset(0% 0% 100% 0%)", duration: 1, ease: "expo.inOut" }, "<0.05")
        .set(".intro-veil", { display: "none" })
        .fromTo(
          ".hero-figure-in",
          { yPercent: 7, autoAlpha: 0, filter: "brightness(0)" },
          { yPercent: 0, autoAlpha: 1, filter: "brightness(1)", duration: 1.7, clearProps: "filter" },
          "-=0.75",
        )
        .fromTo(".hero-line-in", { yPercent: 115 }, { yPercent: 0, duration: 1.2, stagger: 0.1 }, "-=1.45")
        .fromTo(".hero-char", { yPercent: 105 }, { yPercent: 0, duration: 1.3, stagger: 0.045 }, "-=1.3")
        .fromTo(
          header ? [header, ...gsap.utils.toArray<Element>("[data-float]", root.current)] : "[data-float]",
          { autoAlpha: 0, y: 16 },
          { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.07, clearProps: "transform" },
          "-=1.05",
        );

      // 2 — First scroll. Everything is scrubbed, so scrolling back plays it in reverse.
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "+=160%",
          pin: true,
          scrub: true,
          onUpdate: (self) => setHeaderTone(self.progress > 0.38 ? "light" : "dark"),
          onLeaveBack: () => setHeaderTone("dark"),
        },
      });
      tl.to(".hero-figure", { scale: 1.16, duration: 1 }, 0)
        .to(".hero-headline", { xPercent: -40, autoAlpha: 0, duration: 0.5, ease: "power1.in" }, 0)
        .to(".hero-word", { xPercent: -16, duration: 1 }, 0)
        .to(".hero-float", { autoAlpha: 0, y: -24, duration: 0.3, stagger: 0.035 }, 0)
        .to(".hero-black", { opacity: 1, duration: 0.5 }, 0.12)
        .to(".hero-ambient", { opacity: 1, duration: 0.6 }, 0.25)
        .to(".hero-glow", { opacity: 1, duration: 0.65 }, 0.2)
        .fromTo(".hero-end", { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.25, ease: "power2.out" }, 0.68);
    });

    return () => mm.revert();
  }, []);

  return (
    <section ref={root} id="inicio" className="hero" aria-label="Presentación">
      <div className="intro-veil" aria-hidden="true">
        <Logo className="intro-logo" />
      </div>

      {/* Layer 1 — background */}
      <div className="hero-bg" aria-hidden="true" />
      <div className="hero-black" aria-hidden="true" />
      <div className="hero-ambient" aria-hidden="true" />

      {/* Layer 4 — giant wordmark, behind the figure */}
      <p className="hero-word" aria-hidden="true">
        {"GOACTIVE".split("").map((c, i) => (
          <span key={i} className="hero-char-mask">
            <span className="hero-char">{c}</span>
          </span>
        ))}
      </p>

      {/* Layer 2 — headline, partly behind the figure */}
      <div className="hero-headline">
        <p className="eyebrow hero-float" data-float>
          {SITE.tagline}
        </p>
        <h1>
          {LINES.map((line) => (
            <span key={line} className="hero-line">
              <span className="hero-line-in">{line}</span>
            </span>
          ))}
        </h1>
      </div>

      {/* Layer 3 — protagonist */}
      <div className="hero-figure">
        <div className="hero-figure-in" data-intro>
          <img src={asset("/img/figure.webp")} alt="Eduardo Ramos, fisioterapeuta y fundador de GoActive, de frente con los brazos cruzados" width={975} height={1700} fetchPriority="high" />
          <img className="hero-glow" src={asset("/img/figure-glow.webp")} alt="" width={975} height={1700} />
        </div>
      </div>

      <div className="grain" aria-hidden="true" />

      {/* Layer 5 — floating modules */}
      <div className="hero-cta hero-float" data-float>
        <Magnetic>
          <a href={SITE.booking} className="btn btn-dark roll-host">
            <Roll>Reserva tu cita</Roll>
            <span className="btn-dot">
              <ArrowRight size={16} aria-hidden="true" />
            </span>
          </a>
        </Magnetic>
        <a
          href="#tratamientos"
          className="btn btn-ghost roll-host"
          onClick={(e) => {
            e.preventDefault();
            scrollToId("tratamientos");
          }}
        >
          <Roll>Tratamientos</Roll>
        </a>
      </div>

      <aside className="hero-module hero-float" data-float aria-label="Movimiento">
        <div className="hero-module-mark">
          <Logo disc={false} className="logo-anim" />
        </div>
        <div className="hero-module-body">
          <p className="hero-module-title">
            Muévete
            <br />
            mejor.
          </p>
          <div className="motion-meter" aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} style={{ animationDelay: `${i * -0.13}s` }} />
            ))}
          </div>
          <p className="hero-module-cap">Indicador de movimiento</p>
        </div>
      </aside>

      <div className="hero-loc hero-float" data-float>
        <p className="hero-loc-label">Ubicación</p>
        <p className="hero-loc-city">
          <MapPin size={15} aria-hidden="true" />
          {SITE.city}
        </p>
        <p className="hero-loc-meta">{SITE.address.street}</p>
        <p className="hero-loc-meta">
          {SITE.founder.name} — {SITE.founder.role}
        </p>
      </div>

      <div className="hero-strip hero-float" data-float>
        <span>{SITE.tagline}</span>
        <span className="hero-strip-mid">{SITE.city}</span>
        <span className="hero-scroll">
          Scroll
          <span className="hero-scroll-line" aria-hidden="true" />
          <ArrowDown size={14} aria-hidden="true" />
        </span>
      </div>

      <p className="hero-end">
        Entender el cuerpo
        <br />
        para devolverle el movimiento.
      </p>
    </section>
  );
}
