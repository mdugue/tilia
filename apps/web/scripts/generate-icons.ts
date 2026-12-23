// Draws the web icons from the shared mark (packages/ui/src/brand/mark.ts).
// Every size is drawn as vectors at its own resolution, never scaled down
// from a large picture.
//
// - favicon.svg: bare mark, switches with the colour scheme (browser tabs)
// - favicon.ico: 16/32/48 px paper plates, for clients without SVG icons (visible on light and dark)
// - apple-touch-icon.png: opaque square of paper, iOS rounds it
// - icon-192/512.png: rounded paper plate (`any`)
// - icon-maskable-512.png: opaque square, mark inside the safe zone
// - icon-monochrome-512.png: alpha-only mark for themed icons
//
// The site (apps/site/public) carries copies of favicon.svg, favicon.ico and
// apple-touch-icon.png; this script writes them there too, with two pictures
// for the press page: logo.svg (the mark at full detail, for print and large
// sizes) and app-icon.png (1024 px).
//
// Run with `bun apps/web/scripts/generate-icons.ts` (needs Bun.WebView).
import path from "node:path";

import { encodeIco } from "@urahn/ui/brand/ico";
import {
  bareMarkSvg,
  DARK_SCHEME,
  faviconSvg,
  LIGHT_SCHEME,
  MARK_TONES,
  markSvg,
  plateIconFor,
} from "@urahn/ui/brand/mark";

const PUBLIC_DIR = path.join(import.meta.dir, "..", "public");
const SITE_PUBLIC_DIR = path.join(import.meta.dir, "../../site/public");
const SITE_COPIES = ["favicon.svg", "favicon.ico", "apple-touch-icon.png"];

const PLATE_CORNER = 0.225;
/** Maskable crops keep a circle of 80 % of the edge; the mark stays inside. */
const SAFE_ZONE_MARK_SCALE = 0.6;
const ICO_SIZES = [16, 32, 48];
const APPLE_TOUCH_EDGE = 180;
const MANIFEST_EDGES = [192, 512];
const LARGE_EDGE = 512;
const PRESS_EDGE = 1024;

const view = new Bun.WebView({ height: 64, width: 64 });
await view.navigate("data:text/html,<p></p>");

/** Draws an SVG on a canvas of exactly `size` pixels. */
const rasterize = async (svg: string, size: number): Promise<Uint8Array> => {
  const dataUrl = await view.evaluate<string>(`(async () => {
    const image = new Image();
    image.src = "data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}";
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = ${size};
    canvas.height = ${size};
    canvas.getContext("2d").drawImage(image, 0, 0, ${size}, ${size});
    return canvas.toDataURL("image/png");
  })()`);
  const [, base64 = ""] = dataUrl.split(",");
  return Buffer.from(base64, "base64");
};

const write = async (file: string, bytes: Uint8Array | string) => {
  await Bun.write(path.join(PUBLIC_DIR, file), bytes);
  console.info(`wrote ${file}`);
};

try {
  await write("favicon.svg", faviconSvg(LIGHT_SCHEME, DARK_SCHEME));

  const icoImages = [];
  for (const size of ICO_SIZES) {
    const png = await rasterize(plateIconFor(size, PLATE_CORNER), size);
    icoImages.push({ png, size });
  }
  await write("favicon.ico", encodeIco(icoImages));

  await write(
    "apple-touch-icon.png",
    await rasterize(plateIconFor(APPLE_TOUCH_EDGE, 0), APPLE_TOUCH_EDGE)
  );
  for (const size of MANIFEST_EDGES) {
    const png = await rasterize(plateIconFor(size, PLATE_CORNER), size);
    await write(`icon-${size}.png`, png);
  }
  await write(
    "icon-maskable-512.png",
    await rasterize(plateIconFor(LARGE_EDGE, 0), LARGE_EDGE)
  );
  await write(
    "icon-monochrome-512.png",
    await rasterize(
      bareMarkSvg("#ffffff", SAFE_ZONE_MARK_SCALE, MARK_TONES),
      LARGE_EDGE
    )
  );
  for (const file of SITE_COPIES) {
    await Bun.write(
      path.join(SITE_PUBLIC_DIR, file),
      Bun.file(path.join(PUBLIC_DIR, file))
    );
    console.info(`copied ${file} to the site`);
  }
  await Bun.write(
    path.join(SITE_PUBLIC_DIR, "logo.svg"),
    markSvg(LIGHT_SCHEME)
  );
  await Bun.write(
    path.join(SITE_PUBLIC_DIR, "app-icon.png"),
    await rasterize(plateIconFor(PRESS_EDGE, PLATE_CORNER), PRESS_EDGE)
  );
  console.info("wrote logo.svg and app-icon.png for the press page");
} finally {
  view.close();
}
