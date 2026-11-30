"use client";

import { useEffect, useRef } from "react";
import { ArrowRight, ArrowUpRight, MapPin, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import Logo from "./Logo";
import Magnetic from "./Magnetic";
import Roll from "./Roll";
import { SITE } from "@/lib/site";
import { gsap, headerTone, MQ, pageTone, TONE } from "@/lib/motion";

const LINES = ["Tu próximo", "movimiento", "empieza aquí."];

export default function Contact() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia(root);
    mm.add("all", () => {
      pageTone(root.current!, TONE.ink, TONE.blue);
      headerTone(root.current!, "light");
    });
    mm.add(MQ.motion, () => {
      gsap.fromTo(".ct-symbol", { rotate: -28, scale: 0.8 }, { rotate: 0, scale: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom bottom", scrub: true } });
      gsap.fromTo(".ct-line-in", { yPercent: 115 }, { yPercent: 0, duration: 1.2, ease: "expo.out", stagger: 0.1, scrollTrigger: { trigger: ".ct-title", start: "top 82%", toggleActions: "play none none reverse" } });
      gsap.fromTo(".ct-reveal", { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.08, scrollTrigger: { trigger: ".ct-actions", start: "top 90%", toggleActions: "play none none reverse" } });
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={root} id="contacto" className="contact" aria-labelledby="ct-title">
      <Logo disc={false} className="ct-symbol" />

      <p className="eyebrow">Contacto & reserva</p>
      <h2 id="ct-title" className="ct-title">
        {LINES.map((l) => (
          <span key={l} className="ct-line">
            <span className="ct-line-in">{l}</span>
          </span>
        ))}
      </h2>

      <div className="ct-actions">
        <Magnetic className="ct-reveal">
          <a href={SITE.booking} className="btn btn-light btn-xl roll-host">
            <Roll>Reserva tu cita</Roll>
            <span className="btn-dot">
              <ArrowRight size={18} aria-hidden="true" />
            </span>
          </a>
        </Magnetic>
        <Magnetic className="ct-reveal">
          <a href={SITE.tel} className="btn btn-line btn-xl roll-host">
            <Phone size={17} aria-hidden="true" />
            <Roll>Llamar</Roll>
          </a>
        </Magnetic>
        <Magnetic className="ct-reveal">
          <a href={SITE.maps} target="_blank" rel="noopener noreferrer" className="btn btn-line btn-xl roll-host">
            <MapPin size={17} aria-hidden="true" />
            <Roll>Abrir en Google Maps</Roll>
          </a>
        </Magnetic>
        {SITE.whatsapp.enabled ? (
          <Magnetic className="ct-reveal">
            <a href={SITE.whatsapp.url} target="_blank" rel="noopener noreferrer" className="btn btn-line btn-xl roll-host">
              <MessageCircle size={17} aria-hidden="true" />
              <Roll>WhatsApp</Roll>
            </a>
          </Magnetic>
        ) : null}
      </div>

      <address className="ct-info">
        <div className="ct-reveal">
          <p className="ct-label">Teléfono</p>
          <a href={SITE.tel} className="ct-big roll-host">
            <Roll>{SITE.phone}</Roll>
          </a>
        </div>
        <div className="ct-reveal">
          <p className="ct-label">Dirección</p>
          <a href={SITE.maps} target="_blank" rel="noopener noreferrer" className="ct-mid">
            {SITE.address.street}
            <br />
            {SITE.address.postalCode} {SITE.address.locality}
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </div>
        <div className="ct-reveal">
          <p className="ct-label">Al frente</p>
          <p className="ct-mid">
            {SITE.founder.name}
            <br />
            <span className="opacity-70">{SITE.founder.role}</span>
          </p>
        </div>
      </address>

      <footer className="ct-foot">
        <p className="flex items-center gap-2">
          <Logo className="h-6 w-6" disc={false} /> © 2026 {SITE.name}
        </p>
        <p>{SITE.tagline} · {SITE.city}</p>
        <Link href="/privacidad/" className="roll-host underline-offset-4 hover:underline">
          Privacidad y aviso legal
        </Link>
      </footer>
    </section>
  );
}
