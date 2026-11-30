import type { Metadata, Viewport } from "next";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/inter";
import "./globals.css";
import { SITE } from "@/lib/site";

const description =
  "Fisioterapia deportiva, terapia manual, rehabilitación y ejercicio terapéutico en Las Palmas de Gran Canaria. C. Concejal García Feo, 3. Reserva tu cita: 672 09 50 53.";

export const metadata: Metadata = {
  title: "GoActive Fisioterapia | Fisioterapia y movimiento en Las Palmas de Gran Canaria",
  description,
  keywords: ["fisioterapia Las Palmas de Gran Canaria", "fisioterapeuta Las Palmas", "fisioterapia deportiva", "terapia manual", "rehabilitación", "ejercicio terapéutico", "GoActive Fisioterapia"],
  openGraph: {
    title: "GoActive Fisioterapia — El movimiento lo cambia todo",
    description,
    locale: "es_ES",
    type: "website",
    siteName: SITE.name,
  },
  formatDetection: { telephone: true, address: true },
};

export const viewport: Viewport = {
  themeColor: "#080808",
  width: "device-width",
  initialScale: 1,
};

// Local-business structured data. Only facts confirmed by the clinic.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Physiotherapy",
  name: SITE.name,
  description,
  telephone: "+34672095053",
  address: {
    "@type": "PostalAddress",
    streetAddress: SITE.address.street,
    postalCode: SITE.address.postalCode,
    addressLocality: SITE.address.locality,
    addressRegion: SITE.address.region,
    addressCountry: SITE.address.country,
  },
  areaServed: SITE.address.locality,
  founder: { "@type": "Person", name: SITE.founder.name, jobTitle: "Fisioterapeuta" },
  hasMap: SITE.maps,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        {/* Marks JS as available before first paint so the entrance has no flash. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
