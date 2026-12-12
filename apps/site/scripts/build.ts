/**
 * Builds the site into `dist`: every page as a finished HTML file, with the
 * style sheet and the small script in its head, next to the files of
 * `public`. Run with `bun scripts/build.ts`; it needs no installed packages,
 * so the hosting skips the install.
 */
import { cp, mkdir, rm } from "node:fs/promises";
import path from "node:path";

import { OPERATOR, missingOperatorFields } from "../src/operator";
import type { Assets } from "../src/pages/layout";
import { buildSite } from "../src/site";
import { loadNews } from "./changes";

const ROOT = path.join(import.meta.dir, "..");
export const PUBLIC = path.join(ROOT, "public");
const OUT = path.join(ROOT, "dist");

/** One script for the browser, as a single minified file. */
const bundle = async (entry: string): Promise<string> => {
  const built = await Bun.build({
    entrypoints: [path.join(ROOT, entry)],
    format: "iife",
    minify: true,
    target: "browser",
  });
  const [output] = built.outputs;
  if (!(built.success && output)) {
    throw new Error(`The script ${entry} could not be built.`);
  }
  return await output.text();
};

/** The style sheet and the scripts that travel in the head of the pages. */
export const loadAssets = async (): Promise<Assets> => {
  const [css, script, lexicon] = await Promise.all([
    Bun.file(path.join(ROOT, "src/styles.css")).text(),
    bundle("src/client.ts"),
    bundle("src/lexicon.ts"),
  ]);
  return { css, lexicon, script };
};

const build = async (): Promise<number> => {
  const missing = missingOperatorFields(OPERATOR);
  if (missing.length > 0) {
    throw new Error(
      `The legal notice needs ${missing.join(", ")} in src/operator.ts.`
    );
  }
  const [assets, news] = await Promise.all([
    loadAssets(),
    loadNews(),
    (async () => {
      await rm(OUT, { force: true, recursive: true });
      await cp(PUBLIC, OUT, { recursive: true });
    })(),
  ]);
  const files = buildSite(assets, news);
  await Promise.all(
    files.map(async (file) => {
      const target = path.join(OUT, file.path);
      await mkdir(path.dirname(target), { recursive: true });
      await Bun.write(target, file.content);
    })
  );
  return files.length;
};

if (import.meta.main) {
  console.info(`Site built: ${await build()} files in ${OUT}`);
}
