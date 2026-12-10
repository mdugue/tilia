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
// apple-touch-icon.png; this script writes them there too.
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
  MARK_TONES_SMALL,
  PAPER_LIGHT,
  plateIconSvg,
} from "@urahn/ui/brand/mark";

const PUBLIC_DIR = path.join(import.meta.dir, "..", "public");
const SITE_PUBLIC_DIR = path.join(import.meta.dir, "../../site/public");
const SITE_COPIES = ["favicon.svg", "favicon.ico", "apple-touch-icon.png"];

const PLATE_CORNER = 0.225;
/** The mark's share of the edge, as in the desktop app icon. */
const MARK_SCALE = 0.6;
/** Small plates get a larger mark and stronger tones to stay legible. */
const SMALL_MARK_SCALE = 0.68;
const SMALL_EDGE = 48;
/** Below this edge the layers' shadows would only blur the mark. */
const LAYERED_EDGE = 64;
/** Maskable crops keep a circle of 80 % of the edge; the mark stays inside. */
const SAFE_ZONE_MARK_SCALE = 0.6;
const ICO_SIZES = [16, 32, 48];
const APPLE_TOUCH_EDGE = 180;
const MANIFEST_EDGES = [192, 512];
const LARGE_EDGE = 512;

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

const plate = (size: number, corner: number, markScale?: number): string => {
  const small = size <= SMALL_EDGE;
  const defaultScale = small ? SMALL_MARK_SCALE : MARK_SCALE;
  return plateIconSvg({
    corner,
    layered: size >= LAYERED_EDGE,
    markScale: markScale ?? defaultScale,
    scheme: PAPER_LIGHT,
    tones: small ? MARK_TONES_SMALL : MARK_TONES,
  });
};

const write = async (file: string, bytes: Uint8Array | string) => {
  await Bun.write(path.join(PUBLIC_DIR, file), bytes);
  console.info(`wrote ${file}`);
};

try {
  await write("favicon.svg", faviconSvg(LIGHT_SCHEME, DARK_SCHEME));

  const icoImages = [];
  for (const size of ICO_SIZES) {
    const png = await rasterize(plate(size, PLATE_CORNER), size);
    icoImages.push({ png, size });
  }
  await write("favicon.ico", encodeIco(icoImages));

  await write(
    "apple-touch-icon.png",
    await rasterize(plate(APPLE_TOUCH_EDGE, 0), APPLE_TOUCH_EDGE)
  );
  for (const size of MANIFEST_EDGES) {
    const png = await rasterize(plate(size, PLATE_CORNER), size);
    await write(`icon-${size}.png`, png);
  }
  await write(
    "icon-maskable-512.png",
    await rasterize(plate(LARGE_EDGE, 0, SAFE_ZONE_MARK_SCALE), LARGE_EDGE)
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
} finally {
  view.close();
}
