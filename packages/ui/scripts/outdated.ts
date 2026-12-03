import type { Locale } from "@urahn/core";

import { DARK_SCHEME, faviconSvg, LIGHT_SCHEME } from "../src/brand/mark.ts";

/*
 * The notice for a browser that is too old to run the app. The app's own
 * code cannot say it: such a browser fails on the first line it does not
 * know and shows an empty window. So the build puts a small script of the
 * oldest kind into `index.html`, which asks for the newest thing the app
 * relies on and, where it is missing, writes the notice itself, with its
 * own few styles. This is the one text that cannot come from the i18n
 * bundles; it is kept in all their languages here.
 */

export interface OutdatedOptions {
  /** `desktop`: the app runs in the system's web view, which the user updates with the system. */
  kind: "web" | "desktop";
}

interface Notice {
  title: string;
  text: string;
}

const NOTICES: Record<OutdatedOptions["kind"], Record<Locale, Notice>> = {
  desktop: {
    de: {
      text: "Urahn nutzt die Webansicht deines Betriebssystems, und die ist auf diesem Computer zu alt. Aktualisiere macOS oder Windows, dann läuft Urahn.",
      title: "Urahn braucht ein neueres System",
    },
    en: {
      text: "Urahn uses your operating system’s web view, and the one on this computer is too old. Update macOS or Windows, and Urahn will run.",
      title: "Urahn needs a newer system",
    },
    es: {
      text: "Urahn usa la vista web de tu sistema operativo, y la de este ordenador es demasiado antigua. Actualiza macOS o Windows y Urahn funcionará.",
      title: "Urahn necesita un sistema más reciente",
    },
    fr: {
      text: "Urahn utilise la vue web de votre système d’exploitation, et celle de cet ordinateur est trop ancienne. Mettez à jour macOS ou Windows, et Urahn fonctionnera.",
      title: "Urahn a besoin d’un système plus récent",
    },
    pt: {
      text: "O Urahn usa a visualização web do seu sistema operacional, e a deste computador é antiga demais. Atualize o macOS ou o Windows e o Urahn vai funcionar.",
      title: "O Urahn precisa de um sistema mais recente",
    },
  },
  web: {
    de: {
      text: "Mit einer aktuellen Version von Chrome, Edge, Firefox oder Safari läuft Urahn.",
      title: "Dieser Browser ist zu alt für Urahn",
    },
    en: {
      text: "Urahn runs in a current version of Chrome, Edge, Firefox or Safari.",
      title: "This browser is too old for Urahn",
    },
    es: {
      text: "Urahn funciona con una versión actual de Chrome, Edge, Firefox o Safari.",
      title: "Este navegador es demasiado antiguo para Urahn",
    },
    fr: {
      text: "Urahn fonctionne avec une version récente de Chrome, Edge, Firefox ou Safari.",
      title: "Ce navigateur est trop ancien pour Urahn",
    },
    pt: {
      text: "O Urahn funciona com uma versão atual do Chrome, Edge, Firefox ou Safari.",
      title: "Este navegador é antigo demais para o Urahn",
    },
  },
};

/** With `--ui-muted-foreground` of styles.css for the sentence under the title. */
const LIGHT = { ...LIGHT_SCHEME, muted: "#66645f" };
const DARK = { ...DARK_SCHEME, muted: "#a5a39c" };

const paint = (palette: typeof LIGHT): string =>
  `.outdated{background:${palette.background};color:${palette.foreground}}` +
  `.outdated p{color:${palette.muted}}`;

const STYLE =
  ".outdated{position:fixed;inset:0;overflow:auto;margin:0;" +
  'font-family:"Inter Variable",Inter,ui-sans-serif,system-ui,-apple-system,sans-serif}' +
  ".outdated div{max-width:42rem;margin:0 auto;padding:3rem 1.25rem}" +
  ".outdated svg{display:block;width:3.5rem;height:3.5rem;margin-bottom:2rem}" +
  '.outdated h1{margin:0 0 .75rem;font:600 1.875rem/1.25 "Bricolage Grotesque Variable","Bricolage Grotesque",ui-sans-serif,system-ui,sans-serif;letter-spacing:-.025em}' +
  ".outdated p{margin:0;font-size:1.125rem;line-height:1.55}" +
  `@media (min-width:768px){.outdated div{padding-top:5rem}}${paint(LIGHT)}` +
  `@media (prefers-color-scheme:dark){${paint(DARK)}}`;

/** The mark as the browser tab shows it: opaque tones per colour scheme. */
const MARK = faviconSvg(LIGHT, DARK).trim();

/**
 * Written for browsers of any age: no arrow functions, no `const`. The
 * newest thing the app relies on is `Promise.withResolvers` (Chrome 119,
 * Firefox 121, Safari 17.4); ask for whatever replaces it in that role.
 */
const script = (notices: Record<Locale, Notice>): string =>
  `(function(){if(typeof Promise==="function"&&typeof Promise.withResolvers==="function"){return}` +
  `var all=${JSON.stringify(notices)};` +
  `var lang=(navigator.language||"en").slice(0,2).toLowerCase();` +
  `var notice=all[lang]||all.en;` +
  `var style=document.createElement("style");style.textContent=${JSON.stringify(STYLE)};document.head.appendChild(style);` +
  `var main=document.createElement("main");main.className="outdated";main.setAttribute("role","alert");` +
  `main.innerHTML=${JSON.stringify(`<div>${MARK}<h1></h1><p></p></div>`)};` +
  `main.querySelector("h1").textContent=notice.title;main.querySelector("p").textContent=notice.text;` +
  `document.body.appendChild(main)})();`;

/** The tag as it is put into the page; exported for the test. */
export const outdatedScript = ({ kind }: OutdatedOptions): string =>
  script(NOTICES[kind]);

/**
 * Vite plugin that puts the notice into `index.html`. Described by its
 * shape, like `licensesPlugin`, so this package does not need Vite to say it.
 */
export const outdatedPlugin = (options: OutdatedOptions) => ({
  name: "tilia-outdated",
  transformIndexHtml: () => [
    {
      children: outdatedScript(options),
      injectTo: "body" as const,
      tag: "script",
    },
  ],
});
