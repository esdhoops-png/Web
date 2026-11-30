// Builds a plain static copy of the site into ../goactive-web for GitHub Pages.
// Pages ignores folders that start with "_", so Next's own export (which needs /_next) cannot be served there.
import { execSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { build } from "esbuild";

const OUT = join("..", "goactive-web");
execSync("npx next build", { stdio: "inherit" });

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, "media"), { recursive: true });
mkdirSync(join(OUT, "privacidad"), { recursive: true });

await build({
  entryPoints: ["scripts/pages-entry.tsx"],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2020",
  jsx: "automatic",
  alias: { "next/link": "./scripts/pages-link.tsx" },
  define: {
    "process.env.NEXT_PUBLIC_BASE_PATH": '"."',
    // «Reserva tu cita» opens the booking page published next to this folder.
    "process.env.NEXT_PUBLIC_BOOKING_URL": JSON.stringify(process.env.NEXT_PUBLIC_BOOKING_URL ?? "../goactive-gestion/reservar.html"),
    "process.env.NODE_ENV": '"production"',
  },
  outfile: join(OUT, "app.js"),
});

// Styles come from the Next build; font URLs are repointed to ./media.
const chunks = join("out", "_next", "static", "chunks");
const cssFile = readdirSync(chunks).find((f) => f.endsWith(".css"));
const css = readFileSync(join(chunks, cssFile), "utf8").replace(/url\(\.\.\/media\/([^)]+)\)/g, (_m, name) => {
  cpSync(join("out", "_next", "static", "media", basename(name)), join(OUT, "media", basename(name)));
  return `url(media/${basename(name)})`;
});
writeFileSync(join(OUT, "app.css"), css);
cpSync(join("public", "img"), join(OUT, "img"), { recursive: true });
cpSync(join("app", "icon.svg"), join(OUT, "icon.svg"));

// Head tags (title, description, Open Graph, structured data) are taken from the Next export.
const page = (file) => readFileSync(join("out", file), "utf8");
const head = (html) =>
  [/<title>[\s\S]*?<\/title>/, /<meta name="description"[^>]*>/, /<meta name="keywords"[^>]*>/, /<meta name="theme-color"[^>]*>/, /<script type="application\/ld\+json">[\s\S]*?<\/script>/]
    .map((re) => html.match(re)?.[0] ?? "")
    .concat(html.match(/<meta property="og:[^>]*>/g) ?? [])
    .filter(Boolean)
    .join("\n  ");
// Absolute URL of the published folder: link previews (WhatsApp, etc.) need a full image address.
const SITE_URL = process.env.PAGES_URL ?? "https://esdhoops-png.github.io/Web/goactive-web/";
const shell = (headTags, body, base = "") => `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${headTags}
  <meta property="og:image" content="${SITE_URL}img/og.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:url" content="${SITE_URL}">
  <link rel="icon" href="${base}icon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="${base}app.css">
  <script>document.documentElement.classList.add("js")</script>
</head>
<body>
${body}
</body>
</html>
`;

writeFileSync(join(OUT, "index.html"), shell(head(page("index.html")), '<div id="root"></div>\n<script src="app.js"></script>'));

// The privacy page is static text: reuse its exported markup, pointing links back to the site root.
const legalHtml = page(join("privacidad", "index.html"));
const legalMain = legalHtml.match(/<main class="legal">[\s\S]*?<\/main>/)[0].replace('href="/"', 'href="../"');
writeFileSync(join(OUT, "privacidad", "index.html"), shell(head(legalHtml), legalMain, "../"));

console.log(`\nSitio estático listo en ${OUT}`);
