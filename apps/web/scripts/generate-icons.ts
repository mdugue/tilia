// Renders scripts/app-icon.svg into the PNG icons the manifest and iOS need.
// (public/favicon.svg is the reduced two-ring drawing for tab sizes.)
// Run with `bun apps/web/scripts/generate-icons.ts` (needs Bun.WebView).
import path from "node:path";

interface IconSpec {
  file: string;
  size: number;
  /** Maskable and Apple icons are full-bleed squares: the OS rounds them. */
  fullBleed: boolean;
}

const PUBLIC_DIR = path.join(import.meta.dir, "..", "public");
const ICONS: IconSpec[] = [
  { file: "icon-192.png", fullBleed: false, size: 192 },
  { file: "icon-512.png", fullBleed: false, size: 512 },
  { file: "icon-maskable-512.png", fullBleed: true, size: 512 },
  { file: "apple-touch-icon.png", fullBleed: true, size: 180 },
];
const ROUNDED_CORNERS = 'rx="112"';

const pngSize = (bytes: Uint8Array): { width: number; height: number } => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { height: view.getUint32(20), width: view.getUint32(16) };
};

const render = async (
  svg: string,
  icon: IconSpec,
  scale: number
): Promise<void> => {
  const markup = icon.fullBleed ? svg.replace(ROUNDED_CORNERS, "") : svg;
  // Screenshots are taken in device pixels: shrink the viewport by the DPR.
  const edge = icon.size / scale;
  const page = `<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block;width:${edge}px;height:${edge}px}</style>${markup}`;
  await using view = new Bun.WebView({ height: edge, width: edge });
  await view.navigate(`data:text/html;base64,${btoa(page)}`);
  const png = await view.screenshot({ encoding: "buffer", format: "png" });
  const { width, height } = pngSize(png);
  if (width !== icon.size || height !== icon.size) {
    throw new Error(
      `${icon.file}: expected ${icon.size}px, the screenshot is ${width}x${height}`
    );
  }
  await Bun.write(path.join(PUBLIC_DIR, icon.file), png);
  console.info(`wrote ${icon.file} (${width}x${height})`);
};

const svg = await Bun.file(path.join(import.meta.dir, "app-icon.svg")).text();
const probe = new Bun.WebView({ height: 1, width: 1 });
await probe.navigate("data:text/html,<p>");
const scale = await probe.evaluate<number>("devicePixelRatio");
probe.close();
for (const icon of ICONS) {
  await render(svg, icon, scale);
}
Bun.WebView.closeAll();
