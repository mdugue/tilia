/**
 * Draws the pictures a shared link shows, `public/og-<locale>.jpg`: the name
 * and the headline of the start page on its circles of paper, in the styles
 * of the site. Run it after the headline (`hero.title`), the logo or the look
 * of the circles has changed, with `bun scripts/og-images.ts` from apps/site
 * (needs Bun.WebView).
 */
import path from "node:path";

import { headline } from "../src/headline";
import { rings } from "../src/pages/rings";
import { TEXTS } from "../src/site";
import { SITE_LOCALES } from "../src/site-locales";

const PUBLIC = path.join(import.meta.dir, "..", "public");
const WIDTH = 1200;
const HEIGHT = 630;

const dataUrl = async (file: string, type: string): Promise<string> => {
  const bytes = await Bun.file(path.join(PUBLIC, file)).bytes();
  return `data:${type};base64,${bytes.toBase64()}`;
};

const [font, mark, grain, siteStyles] = await Promise.all([
  dataUrl("fonts/bricolage-grotesque-latin-opsz-normal.woff2", "font/woff2"),
  dataUrl("logo.svg", "image/svg+xml"),
  dataUrl("paper/grain.webp", "image/webp"),
  Bun.file(path.join(import.meta.dir, "..", "src", "styles.css")).text(),
]);

/** The styles of the site, so that the circles look as on the start page. */
const styles = siteStyles.replace("/paper/grain.webp", grain);

const page = (title: string): string => `<!doctype html><meta charset="utf-8">
<style>${styles}</style>
<style>
  @font-face { font-family: Bricolage; font-weight: 200 800; src: url("${font}"); }
  body {
    align-items: center; color-scheme: light; display: flex; flex-direction: column;
    font-family: Bricolage; height: ${HEIGHT}px; justify-content: center; margin: 0;
    overflow: hidden; position: relative; text-align: center; width: ${WIDTH}px;
  }
  .hero-rings { inset-block-start: 36px; width: 1120px; }
  p { align-items: center; display: flex; font-size: 46px; font-weight: 600; gap: 18px; letter-spacing: -0.03em; margin: 0 0 40px; position: relative; }
  p img { height: 56px; width: 56px; }
  h1 { font-family: Bricolage; font-size: 100px; font-weight: 700; letter-spacing: -0.045em; line-height: 1; margin: 0; position: relative; }
  .sentence { white-space: nowrap; }
</style>
${rings().markup}<p><img src="${mark}">Urahn</p><h1>${headline(title).markup}</h1>`;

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
    const file = `og-${locale}.jpg`;
    await Bun.write(
      path.join(PUBLIC, file),
      await view.screenshot({ format: "jpeg", quality: 90 })
    );
    console.info(`wrote ${file}`);
  }
} finally {
  view.close();
}
