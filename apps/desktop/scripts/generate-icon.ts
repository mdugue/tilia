// Renders src-tauri/icons/icon.svg to a 1024px PNG and lets the Tauri CLI
// derive every platform icon from it. Run: `bun scripts/generate-icon.ts`
// from apps/desktop (needs Bun.WebView, i.e. macOS).
import path from "node:path";

const ICON_SIZE = 1024;
const iconsDir = path.join(import.meta.dir, "..", "src-tauri", "icons");
const source = path.join(iconsDir, "icon.svg");
const output = path.join(iconsDir, "app-icon.png");

const svg = await Bun.file(source).text();
// Drawn on a canvas inside the page, so the corners stay transparent
// (a window screenshot would come back on an opaque background).
await using view = new Bun.WebView({ height: 64, width: 64 });
await view.navigate("data:text/html,<p></p>");
const dataUrl = await view.evaluate<string>(`(async () => {
  const image = new Image();
  image.src = "data:image/svg+xml;base64,${btoa(svg)}";
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = ${ICON_SIZE};
  canvas.height = ${ICON_SIZE};
  canvas.getContext("2d").drawImage(image, 0, 0, ${ICON_SIZE}, ${ICON_SIZE});
  return canvas.toDataURL("image/png");
})()`);
const [, base64 = ""] = dataUrl.split(",");
await Bun.write(output, Buffer.from(base64, "base64"));

const cli = Bun.spawnSync(["bun", "run", "tauri", "icon", output], {
  cwd: path.join(import.meta.dir, ".."),
  stderr: "inherit",
  stdout: "inherit",
});
await Bun.file(output).delete();
process.exit(cli.exitCode);
