# GoActive Fisioterapia — web

Experiencia de scrollytelling para GoActive Fisioterapia (Las Palmas de Gran Canaria).

Next.js (App Router, exportación estática) · React · TypeScript · Tailwind CSS v4 · GSAP + ScrollTrigger · Lenis · Framer Motion · Lucide.

## Uso

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # genera el sitio estático en ./out
```

`./out` se puede subir a cualquier hosting estático. Si se sirve desde una subcarpeta, compila con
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

- **Fotografías propias.** La figura del hero y de anatomía y las fotos de sección son de banco de imágenes (ver créditos).
  Para sustituirlas basta reemplazar los archivos de `public/img/` con el mismo nombre. `figure.webp` y `body.webp` son
  recortes con fondo transparente; `*-glow.webp` es la capa de luz azul que se intensifica con el scroll.
- **Lista de tratamientos** y textos de las zonas corporales: validar en `lib/site.ts`.
- **Reserva.** `SITE.booking` apunta al teléfono; cambiarlo por la URL de la herramienta de citas si existe.
- **WhatsApp.** Oculto. Se activa con `SITE.whatsapp.enabled = true` cuando se confirme.
- **Datos legales** de `/privacidad` (denominación fiscal, NIF, nº de colegiado, correo).
- Dominio definitivo: añadir `metadataBase` y la URL al JSON-LD en `app/layout.tsx`.

## Créditos de imagen

Fotografías con licencia libre de [Pexels](https://www.pexels.com/license/) y [Unsplash](https://unsplash.com/license).

- Figura (hero y anatomía): Dani Alejandro / Pexels (fotos 2827479 y 2951545), recortadas y regraduadas.
- Metodología 01 y 03: Pexels (fotos 7339493 y 7339492).
- Resto: Unsplash (`photo-1461896836934`, `1519823551278`, `1476480862126`, `1574680096145`, `1483721310020`,
  `1517344884509`, `1486218119243`, `1552674605`).
