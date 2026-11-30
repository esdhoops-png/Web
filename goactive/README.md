# GoActive Fisioterapia — web

Experiencia de scrollytelling para GoActive Fisioterapia (Las Palmas de Gran Canaria).

Next.js (App Router, exportación estática) · React · TypeScript · Tailwind CSS v4 · GSAP + ScrollTrigger · Lenis · Framer Motion · Lucide.

## Uso

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # genera el sitio estático en ./out
```

```bash
npm run build:pages   # copia lista para GitHub Pages en ../goactive-web
```

`../goactive-web` es la versión que se publica en `https://esdhoops-png.github.io/Web/goactive-web/`: se regenera con
ese comando cada vez que cambie la web y se sube junto con el resto. GitHub Pages no sirve la carpeta `_next`, por
eso existe esta copia aparte.

`./out` se puede subir a cualquier otro hosting estático. Si se sirve desde una subcarpeta, compila con
`NEXT_PUBLIC_BASE_PATH=/subcarpeta npm run build`.

## Estructura

- `app/` — layout (SEO, JSON-LD de negocio local), página principal, `/privacidad` y estilos.
- `components/` — una pieza por secuencia: `Hero`, `Anatomy`, `Treatments`, `Manifesto`, `Method`, `Expand`, `Contact`,
  más `Header` (menú), `Cursor`, `Magnetic`, `Marquee`, `MobileBar` y `SmoothScroll`.
- `lib/site.ts` — **todos los datos y textos del negocio** (teléfono, dirección, tratamientos, pasos, zonas).
- `lib/motion.ts` — registro de GSAP, sincronía con Lenis y los cambios de color de fondo ligados al scroll.

## Cómo se comporta

- Escritorio: hero fijado, anatomía fijada, tratamientos en horizontal, metodología fijada.
- Táctil / pantallas estrechas: los tratamientos y la metodología pasan a vertical; barra inferior de reserva.
- `prefers-reduced-motion`: sin Lenis, sin secciones fijadas ni animaciones; todo el contenido queda visible.

## Pendiente de la clínica

- **Fotografías propias.** El hero (`figure.webp`) y el paso «Tratamos» (`m3.webp`) usan fotos de Eduardo Ramos facilitadas
  por la clínica, pero en baja resolución (422×645 y 678×536): conviene sustituirlas por los originales. La figura de
  anatomía y el resto de fotos de sección son de banco de imágenes (ver créditos). Para cambiarlas basta reemplazar los
  archivos de `public/img/` con el mismo nombre. `figure.webp` y `body.webp` son recortes con fondo transparente;
  `*-glow.webp` es la capa de luz azul que se intensifica con el scroll.
- **Lista de tratamientos** y textos de las zonas corporales: validar en `lib/site.ts`.
- **Reserva.** `SITE.booking` apunta al teléfono; cambiarlo por la URL de la herramienta de citas si existe.
- **WhatsApp.** Oculto. Se activa con `SITE.whatsapp.enabled = true` cuando se confirme.
- **Datos legales** de `/privacidad` (denominación fiscal, NIF, nº de colegiado, correo).
- Dominio definitivo: añadir `metadataBase` y la URL al JSON-LD en `app/layout.tsx`.

## Créditos de imagen

Fotografías con licencia libre de [Pexels](https://www.pexels.com/license/) y [Unsplash](https://unsplash.com/license).

- Hero y metodología 03: fotografías de la clínica.
- Figura de anatomía: Dani Alejandro / Pexels (foto 2951545), recortada y regraduada.
- Metodología 01: Pexels (foto 7339493).
- Resto: Unsplash (`photo-1461896836934`, `1519823551278`, `1476480862126`, `1574680096145`, `1483721310020`,
  `1517344884509`, `1486218119243`, `1552674605`).
