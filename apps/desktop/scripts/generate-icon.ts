// Builds every desktop icon. Each platform gets the mark in its own idiom:
//
// - macOS: icon.icns from src-tauri/icons/AppIcon.icon, the Icon Composer
//   document that macOS 26+ also compiles into Assets.car at bundle time.
//   Rendered by Apple's ictool at every size, set on Apple's icon grid.
// - Windows: icon.ico and the Store logos show the bare mark, cut out of
//   mark-fill.png. Windows prefers free-form icons on a
//   transparent background and puts its own plate behind them where needed.
// - Linux: flat rounded plate as PNG.
//
// The flat pictures are drawn as vectors at their own resolution from the
// shared mark (packages/ui/src/brand/mark.ts), never scaled down.
//
// Run: `bun scripts/generate-icon.ts` from apps/desktop (needs Xcode 26+ for
// ictool and iconutil, and Bun.WebView, i.e. macOS).
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { encodeIco } from "@tilia/ui/brand/ico";
import {
  MARK_PIXEL,
  MARK_TONES_PICTURE,
  MARK_TONES_PLATE,
  MARK_TONES_PLATE_SMALL,
  pictureMarkSvg,
  plateIconSvg,
} from "@tilia/ui/brand/mark";

/** Apple's macOS grid: the rounded square is 824 px on a 1024 px canvas. */
const MACOS_GRID = { body: 824, canvas: 1024 };
const MACOS_SHADOW = { blur: 28, color: "rgba(0, 0, 0, 0.28)", offsetY: 12 };
/** Point sizes of an .iconset; each one also exists at 2x. */
const ICONSET_POINTS = [16, 32, 128, 256, 512];

const PLATE_CORNER = 0.225;
const MARK_SCALE = 0.75;
const SMALL_MARK_SCALE = 0.84;
const SMALL_EDGE = 48;
/** A free-form icon fills its square but for a hairline of air. */
const BARE_MARK_SCALE = 0.96;

/** Microsoft's minimum set plus 64 px for 200 % scaling of 32 px slots. */
const ICO_SIZES = [16, 24, 32, 48, 64, 256];
const LINUX_PNGS = [
  { file: "32x32.png", size: 32 },
  { file: "64x64.png", size: 64 },
  { file: "128x128.png", size: 128 },
  { file: "128x128@2x.png", size: 256 },
  { file: "icon.png", size: 512 },
];
const STORE_LOGO = { file: "StoreLogo.png", size: 50 };
const STORE_SQUARES = [30, 44, 71, 89, 107, 142, 150, 284, 310];

const iconsDir = path.join(import.meta.dir, "..", "src-tauri", "icons");
const iconDocument = path.join(iconsDir, "AppIcon.icon");

const run = (command: string[]): string => {
  const result = Bun.spawnSync(command, { stderr: "inherit" });
  if (result.exitCode !== 0) {
    throw new Error(`${command.join(" ")} exited with ${result.exitCode}`);
  }
  return result.stdout.toString().trim();
};

const ictool = path.join(
  run(["xcode-select", "-p"]),
  "..",
  "Applications",
  "Icon Composer.app",
  "Contents",
  "Executables",
  "ictool"
);

const view = new Bun.WebView({ height: 64, width: 64 });
await view.navigate("data:text/html,<p></p>");

/** Runs canvas drawing code in the page and returns the canvas as PNG. */
const drawPng = async (size: number, draw: string): Promise<Uint8Array> => {
  const dataUrl = await view.evaluate<string>(`(async () => {
    const load = async (url) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return image;
    };
    const canvas = document.createElement("canvas");
    canvas.width = ${size};
    canvas.height = ${size};
    const context = canvas.getContext("2d");
    ${draw}
    return canvas.toDataURL("image/png");
  })()`);
  const [, base64 = ""] = dataUrl.split(",");
  return Buffer.from(base64, "base64");
};

/** Draws an SVG on a canvas of exactly `size` pixels. */
const rasterize = async (svg: string, size: number): Promise<Uint8Array> => {
  const url = `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
  return await drawPng(
    size,
    `context.drawImage(await load("${url}"), 0, 0, ${size}, ${size});`
  );
};

/** One macOS icon: ictool's rounded square on Apple's grid with its shadow. */
const macosIcon = async (size: number, work: string): Promise<Uint8Array> => {
  const share = size / MACOS_GRID.canvas;
  const body = Math.round(MACOS_GRID.body * share);
  const exported = path.join(work, `body-${size}.png`);
  const edge = String(body);
  run([
    ictool,
    iconDocument,
    "--export-image",
    "--output-file",
    exported,
    "--platform",
    "macOS",
    "--rendition",
    "Default",
    "--width",
    edge,
    "--height",
    edge,
    "--scale",
    "1",
  ]);
  const bytes = await Bun.file(exported).bytes();
  const inset = (size - body) / 2;
  return await drawPng(
    size,
    `context.shadowBlur = ${MACOS_SHADOW.blur * share};
    context.shadowColor = "${MACOS_SHADOW.color}";
    context.shadowOffsetY = ${MACOS_SHADOW.offsetY * share};
    context.drawImage(await load("data:image/png;base64,${bytes.toBase64()}"), ${inset}, ${inset});`
  );
};

const backgroundBytes = await Bun.file(
  path.join(iconDocument, "Assets", "bg.png")
).bytes();
const background = `data:image/png;base64,${backgroundBytes.toBase64()}`;

const plate = (size: number): string => {
  const small = size <= SMALL_EDGE;
  return plateIconSvg({
    background,
    corner: PLATE_CORNER,
    markScale: small ? SMALL_MARK_SCALE : MARK_SCALE,
    tones: small ? MARK_TONES_PLATE_SMALL : MARK_TONES_PLATE,
  });
};
// A more saturated picture: the bare mark must hold on a white surface.
const markFillBytes = await Bun.file(
  path.join(iconsDir, "mark-fill.png")
).bytes();
const markFill = `data:image/png;base64,${markFillBytes.toBase64()}`;
/** Up to this edge the mark is drawn on the pixel grid, edge to edge. */
const PIXEL_GRID_EDGE = 24;
const bareMark = (size: number): string =>
  size <= PIXEL_GRID_EDGE
    ? pictureMarkSvg(markFill, 1, MARK_TONES_PICTURE, MARK_PIXEL)
    : pictureMarkSvg(markFill, BARE_MARK_SCALE, MARK_TONES_PICTURE);

const write = async (file: string, bytes: Uint8Array) => {
  await Bun.write(path.join(iconsDir, file), bytes);
  console.info(`wrote ${file}`);
};

const work = await mkdtemp(path.join(tmpdir(), "urahn-icon-"));
try {
  const iconset = path.join(work, "icon.iconset");
  await mkdir(iconset);
  for (const points of ICONSET_POINTS) {
    for (const scale of [1, 2]) {
      const suffix = scale === 1 ? "" : "@2x";
      const name = `icon_${points}x${points}${suffix}.png`;
      const png = await macosIcon(points * scale, work);
      await Bun.write(path.join(iconset, name), png);
    }
  }
  run([
    "iconutil",
    "-c",
    "icns",
    iconset,
    "-o",
    path.join(iconsDir, "icon.icns"),
  ]);
  console.info("wrote icon.icns");

  const icoImages = [];
  for (const size of ICO_SIZES) {
    icoImages.push({ png: await rasterize(bareMark(size), size), size });
  }
  await write("icon.ico", encodeIco(icoImages));
  await write(
    STORE_LOGO.file,
    await rasterize(bareMark(STORE_LOGO.size), STORE_LOGO.size)
  );
  for (const size of STORE_SQUARES) {
    const png = await rasterize(bareMark(size), size);
    await write(`Square${size}x${size}Logo.png`, png);
  }

  for (const { file, size } of LINUX_PNGS) {
    await write(file, await rasterize(plate(size), size));
  }
} finally {
  view.close();
  await rm(work, { force: true, recursive: true });
}
