import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacidad y aviso legal | GoActive Fisioterapia",
  description: "Información sobre privacidad, cookies y titularidad del sitio web de GoActive Fisioterapia.",
};

export default function Privacidad() {
  return (
    <main className="legal">
      <Link href="/" className="legal-back">
        <Logo className="h-9 w-9" /> Volver a {SITE.name}
      </Link>
      <h1>Privacidad y aviso legal</h1>

      <h2>Qué datos recoge esta web</h2>
      <p>
        Ninguno. Este sitio no tiene formularios, no utiliza cookies propias ni de terceros, no incluye herramientas de analítica y no carga
        recursos desde servidores externos: las tipografías y las imágenes se sirven desde el propio sitio.
      </p>

      <h2>Contacto con la clínica</h2>
      <p>
        Los botones de reserva y llamada abren la aplicación de teléfono de tu dispositivo. El botón de mapa abre Google Maps, un servicio
        externo con su propia política de privacidad. Los datos que facilites por teléfono o en consulta se tratan únicamente para gestionar
        tu cita y tu atención.
      </p>

      <h2>Titular del sitio</h2>
      <p>
        {SITE.name} · {SITE.address.street}, {SITE.address.postalCode} {SITE.address.locality} · Tel. {SITE.phone}
      </p>
      <p className="legal-todo">
        Pendiente de completar por la clínica: denominación fiscal, NIF, número de colegiado, correo de contacto y procedimiento para ejercer
        los derechos de acceso, rectificación y supresión.
      </p>
    </main>
  );
}
