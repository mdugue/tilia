// Draws the web icons from the shared mark (packages/ui/src/brand/mark.ts)
// and the app icon's background picture. Every size is drawn as vectors at
// its own resolution, never scaled down from a large picture.
//
// - favicon.svg: bare mark, switches with the colour scheme (browser tabs)
// - favicon.ico: 16/32/48 px, the bare mark cut out of mark-fill.png, for clients without SVG icons (visible on light and dark)
// - apple-touch-icon.png: opaque square, iOS rounds it
// - icon-192/512.png: rounded plate (`any`)
// - icon-maskable-512.png: opaque square, mark inside the safe zone
// - icon-monochrome-512.png: alpha-only mark for themed icons
//
// Run with `bun apps/web/scripts/generate-icons.ts` (needs Bun.WebView).
import path from "node:path";

import { encodeIco } from "@tilia/ui/brand/ico";
import {
  bareMarkSvg,
  faviconSvg,
  pictureMarkSvg,
  MARK_PIXEL,
  MARK_TONES,
  MARK_TONES_PICTURE,
  MARK_TONES_PLATE,
  MARK_TONES_PLATE_SMALL,
  plateIconSvg,
} from "@tilia/ui/brand/mark";

const PUBLIC_DIR = path.join(import.meta.dir, "..", "public");
const DESKTOP_ICONS = path.join(
  import.meta.dir,
  "../../desktop/src-tauri/icons"
);
const BACKGROUND = path.join(DESKTOP_ICONS, "AppIcon.icon/Assets/bg.png");
/** A more saturated picture: the bare mark must hold on a white surface. */
const MARK_FILL = path.join(DESKTOP_ICONS, "mark-fill.png");

/** `--ui-background` / `--ui-foreground` of packages/ui/src/styles.css. */
const LIGHT = { background: "#ffffff", foreground: "#1d1c1a" };
const DARK = { background: "#171716", foreground: "#ecebe7" };

const PLATE_CORNER = 0.225;
/** The mark's share of the edge, as in the desktop app icon. */
const MARK_SCALE = 0.75;
/** Small plates get a larger mark and stronger tones to stay legible. */
const SMALL_MARK_SCALE = 0.84;
const SMALL_EDGE = 48;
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

const backgroundBytes = await Bun.file(BACKGROUND).bytes();
const background = `data:image/png;base64,${backgroundBytes.toBase64()}`;
const markFillBytes = await Bun.file(MARK_FILL).bytes();
const markFill = `data:image/png;base64,${markFillBytes.toBase64()}`;

const plate = (size: number, corner: number, markScale?: number): string => {
  const small = size <= SMALL_EDGE;
  const defaultScale = small ? SMALL_MARK_SCALE : MARK_SCALE;
  return plateIconSvg({
    background,
    corner,
    markScale: markScale ?? defaultScale,
    tones: small ? MARK_TONES_PLATE_SMALL : MARK_TONES_PLATE,
  });
};

const write = async (file: string, bytes: Uint8Array | string) => {
  await Bun.write(path.join(PUBLIC_DIR, file), bytes);
  console.info(`wrote ${file}`);
};

try {
  await write("favicon.svg", faviconSvg(LIGHT, DARK));

  const icoImages = [];
  for (const size of ICO_SIZES) {
    // 16 px on the pixel grid; 32 and 48 px are its whole multiples.
    const svg = pictureMarkSvg(markFill, 1, MARK_TONES_PICTURE, MARK_PIXEL);
    const png = await rasterize(svg, size);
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
} finally {
  view.close();
}
