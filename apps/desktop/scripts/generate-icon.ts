// Builds every desktop icon from the shared mark
// (packages/ui/src/brand/mark.ts): rings in tones of ink on paper.
//
// - macOS 26+: src-tauri/icons/AppIcon.icon, the Icon Composer document that
//   the bundle compiles into Assets.car. This script writes its three layers
//   and icon.json; macOS adds Liquid Glass, light and shadow itself, and
//   switches to warm anthracite in dark mode.
// - Older macOS: icon.icns, the paper plate on Apple's icon grid with its
//   shadow, the layers cut as from paper.
// - Windows: icon.ico and the Store logos, the paper plate with rounded
//   corners, which holds on light and dark taskbars alike.
// - Linux: the same plate as PNG.
//
// Every picture is drawn as vectors at its own resolution, never scaled
// down from a large one.
//
// Run: `bun scripts/generate-icon.ts` from apps/desktop (needs Bun.WebView).
import path from "node:path";

import { encodeIcns, encodeIco } from "@urahn/ui/brand/ico";
import {
  MARK,
  MARK_TONES,
  MARK_TONES_SMALL,
  markLayerPaths,
  mixHex,
  PAPER_DARK,
  PAPER_LIGHT,
  plateIconSvg,
} from "@urahn/ui/brand/mark";

/** Apple's macOS grid: the rounded square is 824 px on a 1024 px canvas. */
const MACOS_GRID = { body: 824, canvas: 1024 };
const MACOS_SHADOW = { blur: 28, color: "rgba(0, 0, 0, 0.28)", offsetY: 12 };
/** Apple's corner on that grid: 185.4 of 824. */
const MACOS_CORNER = 0.225;
/** Point sizes of an .icns; each one also exists at 2x. */
const ICNS_POINTS = [16, 32, 128, 256, 512];

const PLATE_CORNER = 0.225;
const MARK_SCALE = 0.6;
const SMALL_MARK_SCALE = 0.68;
const SMALL_EDGE = 48;
/** Below this edge the layers' shadows would only blur the mark. */
const LAYERED_EDGE = 64;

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

/** Icon Composer draws its layers on a 1024 px canvas. */
const COMPOSER_EDGE = 1024;
const LAYER_NAMES = ["ring-outer", "ring-middle", "core"];
/** Shadow strength of each layer group in Icon Composer. */
const COMPOSER_SHADOW = 0.5;

const iconsDir = path.join(import.meta.dir, "..", "src-tauri", "icons");
const iconDocument = path.join(iconsDir, "AppIcon.icon");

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

const svgUrl = (svg: string): string =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

/** Draws an SVG on a canvas of exactly `size` pixels. */
const rasterize = async (svg: string, size: number): Promise<Uint8Array> =>
  await drawPng(
    size,
    `context.drawImage(await load("${svgUrl(svg)}"), 0, 0, ${size}, ${size});`
  );

const plate = (size: number, corner = PLATE_CORNER): string => {
  const small = size <= SMALL_EDGE;
  return plateIconSvg({
    corner,
    layered: size >= LAYERED_EDGE,
    markScale: small ? SMALL_MARK_SCALE : MARK_SCALE,
    scheme: PAPER_LIGHT,
    tones: small ? MARK_TONES_SMALL : MARK_TONES,
  });
};

/** One macOS icon: the plate on Apple's grid with its shadow. */
const macosIcon = async (size: number): Promise<Uint8Array> => {
  const share = size / MACOS_GRID.canvas;
  const body = Math.round(MACOS_GRID.body * share);
  const inset = (size - body) / 2;
  return await drawPng(
    size,
    `context.shadowBlur = ${MACOS_SHADOW.blur * share};
    context.shadowColor = "${MACOS_SHADOW.color}";
    context.shadowOffsetY = ${MACOS_SHADOW.offsetY * share};
    context.drawImage(await load("${svgUrl(plate(body, MACOS_CORNER))}"), ${inset}, ${inset}, ${body}, ${body});`
  );
};

/** `#rrggbb` as Icon Composer writes colours. */
const composerColor = (hex: string): string => {
  const parts = (hex.match(/[\da-f]{2}/giu) ?? []).map((pair) =>
    (Number.parseInt(pair, 16) / 255).toFixed(5)
  );
  return `srgb:${parts.join(",")},1.00000`;
};

const toneColor = (scheme: typeof PAPER_LIGHT, index: number): string =>
  mixHex(scheme.ink, scheme.ground, MARK_TONES[index] ?? 1);

/** The plate's ground as Icon Composer's fill: light falls from above. */
const gradient = (scheme: typeof PAPER_LIGHT) => ({
  "linear-gradient": [composerColor(scheme.top), composerColor(scheme.ground)],
  orientation: { start: { x: 0.5, y: 0 }, stop: { x: 0.5, y: 1 } },
});
/** The three layers of the Icon Composer document, light tones in the SVG. */
const writeComposerDocument = async (): Promise<void> => {
  const scale = (COMPOSER_EDGE * MARK_SCALE) / MARK.diameter;
  const middle = COMPOSER_EDGE / 2;
  const paths = markLayerPaths();
  for (const [index, name] of LAYER_NAMES.entries()) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${COMPOSER_EDGE} ${COMPOSER_EDGE}">
  <g transform="translate(${middle} ${middle}) scale(${scale.toFixed(4)}) translate(${-MARK.center} ${-MARK.center})">
    <path d="${paths[index]}" fill="${toneColor(PAPER_LIGHT, index)}" fill-rule="evenodd" />
  </g>
</svg>
`;
    await Bun.write(path.join(iconDocument, "Assets", `${name}.svg`), svg);
  }
  // Innermost first: Icon Composer stacks the first group on top.
  const groups = [...LAYER_NAMES.entries()]
    .toReversed()
    .map(([index, name]) => ({
      layers: [
        {
          "fill-specializations": [
            {
              appearance: "dark",
              value: { solid: composerColor(toneColor(PAPER_DARK, index)) },
            },
          ],
          glass: true,
          "image-name": `${name}.svg`,
          name,
        },
      ],
      shadow: { kind: "neutral", opacity: COMPOSER_SHADOW },
      translucency: { enabled: false, value: 0 },
    }));
  const document = {
    "fill-specializations": [
      { value: gradient(PAPER_LIGHT) },
      { appearance: "dark", value: gradient(PAPER_DARK) },
    ],
    groups,
    "supported-platforms": { squares: "shared" },
  };
  await Bun.write(
    path.join(iconDocument, "icon.json"),
    `${JSON.stringify(document, null, 2)}\n`
  );
  console.info("wrote AppIcon.icon");
};

const write = async (file: string, bytes: Uint8Array) => {
  await Bun.write(path.join(iconsDir, file), bytes);
  console.info(`wrote ${file}`);
};

try {
  await writeComposerDocument();

  const icnsImages = [];
  for (const points of ICNS_POINTS) {
    for (const scale of [1, 2] as const) {
      icnsImages.push({ png: await macosIcon(points * scale), points, scale });
    }
  }
  await write("icon.icns", encodeIcns(icnsImages));

  const icoImages = [];
  for (const size of ICO_SIZES) {
    icoImages.push({ png: await rasterize(plate(size), size), size });
  }
  await write("icon.ico", encodeIco(icoImages));
  await write(
    STORE_LOGO.file,
    await rasterize(plate(STORE_LOGO.size), STORE_LOGO.size)
  );
  for (const size of STORE_SQUARES) {
    await write(
      `Square${size}x${size}Logo.png`,
      await rasterize(plate(size), size)
    );
  }

  for (const { file, size } of LINUX_PNGS) {
    await write(file, await rasterize(plate(size), size));
  }
} finally {
  view.close();
}
