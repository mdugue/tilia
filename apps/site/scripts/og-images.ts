/**
 * Draws the pictures a shared link shows, `public/og-<locale>.png`: the name,
 * the headline of the start page and the app icon on the ground of the site.
 * Run it after the headline (`hero.title`) or the icon has changed, with
 * `bun scripts/og-images.ts` from apps/site (needs Bun.WebView).
 */
import path from "node:path";

import { headline } from "../src/headline";
import { TEXTS } from "../src/site";
import { SITE_LOCALES } from "../src/site-locales";

const PUBLIC = path.join(import.meta.dir, "..", "public");
const WIDTH = 1200;
const HEIGHT = 630;

const dataUrl = async (file: string, type: string): Promise<string> => {
  const bytes = await Bun.file(path.join(PUBLIC, file)).bytes();
  return `data:${type};base64,${bytes.toBase64()}`;
};

const [font, mark, icon] = await Promise.all([
  dataUrl("fonts/bricolage-grotesque-latin-opsz-normal.woff2", "font/woff2"),
  dataUrl("logo.svg", "image/svg+xml"),
  dataUrl("app-icon.png", "image/png"),
]);

/** Colours and type as in `src/styles.css`. */
const page = (title: string): string => `<!doctype html><meta charset="utf-8">
<style>
  @font-face { font-family: Bricolage; font-weight: 200 800; src: url("${font}"); }
  * { box-sizing: border-box; margin: 0; }
  body {
    align-items: center; background: #f6f5f2; color: #1d1c1a; display: flex;
    font-family: Bricolage; gap: 72px; height: ${HEIGHT}px; overflow: hidden;
    padding: 0 88px 0 80px; width: ${WIDTH}px;
  }
  div { flex: 1; }
  p { align-items: center; display: flex; font-size: 40px; font-weight: 600; gap: 16px; letter-spacing: -0.03em; margin-bottom: 44px; }
  p img { height: 44px; width: 44px; }
  h1 { font-size: 78px; font-weight: 700; letter-spacing: -0.045em; line-height: 1.02; text-wrap: balance; }
  .sentence { display: block; }
  .icon { filter: drop-shadow(0 2px 3px rgb(43 33 22 / 0.1)) drop-shadow(0 22px 36px rgb(43 33 22 / 0.16)); height: 368px; width: 368px; }
</style>
<div><p><img src="${mark}">Urahn</p><h1>${headline(title).markup}</h1></div>
<img class="icon" src="${icon}">`;

const view = new Bun.WebView({ height: HEIGHT, width: WIDTH });
try {
  // The size given above includes Chrome's own bars, this one does not.
  await view.navigate("data:text/html,<p></p>");
  await view.resize(WIDTH, HEIGHT);
  for (const locale of SITE_LOCALES) {
    const html = page(TEXTS[locale].hero.title);
    await view.navigate(
      `data:text/html;base64,${Buffer.from(html).toString("base64")}`
    );
    await view.evaluate(
      "Promise.all([document.fonts.ready, ...[...document.images].map((image) => image.decode())]).then(() => true)"
    );
    const file = `og-${locale}.png`;
    await Bun.write(path.join(PUBLIC, file), await view.screenshot());
    console.info(`wrote ${file}`);
  }
} finally {
  view.close();
}
