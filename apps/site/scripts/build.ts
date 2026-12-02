/**
 * Builds the site into `dist`: every page as a finished HTML file, with the
 * style sheet and the small script in its head, next to the files of
 * `public`. Run with `bun scripts/build.ts`; it needs no installed packages,
 * so the hosting skips the install.
 */
import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";

import { OPERATOR, missingOperatorFields } from "../src/operator";
import { buildSite } from "../src/site";

const ROOT = path.join(import.meta.dir, "..");
const OUT = path.join(ROOT, "dist");

/** The script for the head, as plain JavaScript. */
const bundleClient = async (): Promise<string> => {
  const result = await Bun.build({
    entrypoints: [path.join(ROOT, "src/client.ts")],
    format: "iife",
    minify: true,
    target: "browser",
  });
  const [output] = result.outputs;
  if (!(result.success && output)) {
    throw new Error("The script for the page head could not be built.");
  }
  return await output.text();
};

export const build = async (): Promise<number> => {
  const [css, script] = await Promise.all([
    Bun.file(path.join(ROOT, "src/styles.css")).text(),
    bundleClient(),
  ]);
  await rm(OUT, { force: true, recursive: true });
  await cp(path.join(ROOT, "public"), OUT, { recursive: true });
  const files = buildSite({ css, script });
  for (const file of files) {
    const target = path.join(OUT, file.path);
    await mkdir(path.dirname(target), { recursive: true });
    await Bun.write(target, file.content);
  }
  return files.length;
};

if (import.meta.main) {
  const count = await build();
  const missing = missingOperatorFields(OPERATOR);
  if (missing.length > 0) {
    console.warn(
      `Legal notice incomplete, do not publish: ${missing.join(", ")} missing in src/operator.ts.`
    );
  }
  console.info(`Site built: ${count} files in ${OUT}`);
}
