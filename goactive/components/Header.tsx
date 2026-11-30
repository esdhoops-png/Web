"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useScroll, useSpring } from "framer-motion";
import { ArrowUpRight, Phone } from "lucide-react";
import Logo from "./Logo";
import Roll from "./Roll";
import Magnetic from "./Magnetic";
import { NAV, SITE } from "@/lib/site";
import { getLenis, scrollToId } from "@/lib/motion";

const EASE = [0.76, 0, 0.24, 1] as const;

function useCanaryTime() {
  const [time, setTime] = useState("--:--");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: "Atlantic/Canary" });
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = window.setInterval(tick, 20_000);
    return () => window.clearInterval(id);
  }, []);
  return time;
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const time = useCanaryTime();
  const toggle = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    const lenis = getLenis();
    if (!open) {
      lenis?.start();
      return;
    }
    lenis?.stop();
    document.documentElement.classList.add("menu-open");
    const t = window.setTimeout(() => firstLink.current?.focus(), 350);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("menu-open");
    };
  }, [open]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    getLenis()?.start();
    // Let the menu start closing before the page travels.
    window.setTimeout(() => scrollToId(id), open ? 250 : 0);
    history.replaceState(null, "", `#${id}`);
  };

  return (
    <>
      <motion.div className="scroll-progress" style={{ scaleX: progress }} aria-hidden="true" />

      <header className="site-header" data-float>
        <a href="#inicio" onClick={go("inicio")} className="brand roll-host" aria-label={`${SITE.name}, inicio`}>
          <Logo className="h-9 w-9" />
          <span className="brand-name">
            <Roll>GoActive</Roll>
          </span>
        </a>

        <nav className="header-nav" aria-label="Principal">
          {NAV.map((item) => (
            <a key={item.id} href={`#${item.id}`} onClick={go(item.id)} className="roll-host">
              <Roll>{item.label}</Roll>
            </a>
          ))}
        </nav>

        <div className="header-right">
          <p className="header-time">
            <span>Las Palmas</span>
            <span className="tabular-nums">{time} · WET</span>
          </p>
          <Magnetic strength={0.25}>
            <button
              ref={toggle}
              type="button"
              className="menu-btn"
              aria-expanded={open}
              aria-controls="menu"
              onClick={() => setOpen((v) => !v)}
            >
              <span className={`menu-icon ${open ? "is-open" : ""}`} aria-hidden="true">
                <i />
                <i />
              </span>
              <span>{open ? "Cerrar" : "Menú"}</span>
            </button>
          </Magnetic>
        </div>
      </header>

      <AnimatePresence>
        {open ? (
          <motion.div
            id="menu"
            className="menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menú de navegación"
            initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ clipPath: "inset(100% 0% 0% 0%)" }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <Logo disc={false} className="menu-symbol" />
            <nav className="menu-links" aria-label="Secciones">
              {NAV.map((item, i) => (
                <div key={item.id} className="menu-link-mask">
                  <motion.a
                    ref={i === 0 ? firstLink : undefined}
                    href={`#${item.id}`}
                    onClick={go(item.id)}
                    className="menu-link"
                    initial={{ y: "110%" }}
                    animate={{ y: "0%" }}
                    exit={{ y: "-110%" }}
                    transition={{ duration: 0.8, ease: EASE, delay: 0.12 + i * 0.06 }}
                  >
                    <span className="menu-link-n">0{i + 1}</span>
                    {item.label}
                  </motion.a>
                </div>
              ))}
            </nav>
            <motion.div
              className="menu-foot"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
            >
              <a href={SITE.tel} className="roll-host">
                <Phone size={16} aria-hidden="true" /> <Roll>{SITE.phone}</Roll>
              </a>
              <a href={SITE.maps} target="_blank" rel="noopener noreferrer" className="roll-host">
                <Roll>{`${SITE.address.street}, ${SITE.address.postalCode} ${SITE.address.locality}`}</Roll>
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
