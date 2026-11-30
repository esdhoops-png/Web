"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Phone } from "lucide-react";
import { SITE } from "@/lib/site";

/** Discreet booking bar for touch screens. Hidden over the hero and once the contact block is on screen. */
export default function MobileBar() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const contact = document.getElementById("contacto");
    const update = () => {
      const past = window.scrollY > window.innerHeight * 0.9;
      const atContact = contact ? contact.getBoundingClientRect().top < window.innerHeight * 0.7 : false;
      setShow(past && !atContact);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <motion.div
      className="mobile-bar"
      initial={false}
      animate={{ y: show ? 0 : 96, opacity: show ? 1 : 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      inert={!show}
    >
      <a href={SITE.booking} className="mobile-bar-main">
        Reserva tu cita <ArrowRight size={16} aria-hidden="true" />
      </a>
      <a href={SITE.tel} className="mobile-bar-call" aria-label={`Llamar al ${SITE.phone}`}>
        <Phone size={18} aria-hidden="true" />
      </a>
    </motion.div>
  );
}
