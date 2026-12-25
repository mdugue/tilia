// Takes the picture the video about the name flies over
// (`src/parts/opener.tsx`): the tree of the demo family, dark, laid out large
// and drawn three times as sharp, since the shot looks at it from very close.
// Writes `public/openers/tree.<lang>.jpg`. The tutorials open on paper
// (`scripts/flight.ts`).
//
//   bun run --filter @urahn/web build
//   bun run --filter @urahn/video opener
import path from "node:path";

import type { Locator } from "@playwright/test";

import { TONES } from "../src/parts/brand";
import type { Tone } from "../src/parts/brand";
import { langFromArgs } from "../src/parts/lang";
import { BLURRED_SCALE, blurredOf } from "../src/parts/opener";
import { openApp } from "./recorder";
import type { OpenApp } from "./recorder";
import { openTreeOf } from "./tree";

const ROOT = path.join(import.meta.dir, "..");
/** Laid out large, so a tree has room, and sharp enough to come close. */
const VIEWPORT = { height: 1440, width: 2560 };
const SCALE = 3;
const JPEG_QUALITY = 90;
/** Branches open one after the other; this many rounds is more than the demo has. */
const MAX_ROUNDS = 12;
const SETTLE_MS = 1600;
/** In pixels of the smaller copy: about 10 px of the video at the focus. */
const BLUR_SIGMA = 2.5;

/** Opens every branch of the tree and fits it into the canvas. */
const wholeTree = async ({ page, t }: OpenApp, root: string) => {
  const canvas = page.getByRole("group", {
    name: t("graph:canvas.label", { name: root }),
  });
  await canvas.waitFor();
  // "Show the children of …", "Show the parents of …", in any language.
  const opens = [
    "graph:node.expandChildren",
    "graph:node.expandFamily",
    "graph:node.expandParents",
  ].map((key) => t(key, { name: "\u0000" }).split("\u0000")[0] ?? key);
  const closed = canvas.getByRole("button", {
    name: new RegExp(
      `^(${opens.map((text) => RegExp.escape(text)).join("|")})`,
      "u"
    ),
  });
  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    if ((await closed.count()) === 0) {
      break;
    }
    await closed.first().click();
    await page.waitForTimeout(400);
  }
  return canvas;
};

/** Hides what is not the drawing: the panel beside it and the zoom buttons. */
const onlyTheDrawing = async ({ page, t }: OpenApp, canvas: Locator) => {
  await page.addStyleTag({ content: "aside { display: none !important; }" });
  await canvas.getByRole("button", { name: t("common:canvas.fit") }).click();
  await page.waitForTimeout(SETTLE_MS);
  await canvas
    .getByRole("button", { name: t("common:canvas.zoomIn") })
    .evaluate((button) => {
      const bar = button.parentElement;
      if (bar) {
        bar.style.visibility = "hidden";
      }
    });
};

/**
 * The app in its dark look, but on the colour of the topic: the ground takes
 * the tone's middle, cards a darker step of it, so the light writing on
 * them stands out as it does in the app.
 */
const toned = ({ mid, deep }: Tone): string => `:root {
  --ui-background: ${mid} !important;
  --urahn-surface: ${mid} !important;
  --urahn-elevated: color-mix(in srgb, ${deep} 70%, black) !important;
  --ui-border: rgb(243 241 236 / 0.16) !important;
}`;

const lang = langFromArgs(process.argv);
const app = await openApp({
  colorScheme: "dark",
  demo: true,
  lang,
  route: "/family",
  scale: SCALE,
  viewport: VIEWPORT,
});
try {
  await app.page.addStyleTag({ content: toned(TONES.forest) });
  await openTreeOf(app, "Sabine Wolf");
  const subject = await wholeTree(app, "Sabine Wolf");
  await onlyTheDrawing(app, subject);
  const file = path.join(ROOT, `public/openers/tree.${lang}.jpg`);
  await subject.screenshot({ path: file, quality: JPEG_QUALITY, type: "jpeg" });
  // The copy out of focus: a quarter of the size, blurred once.
  const blurred = path.join(ROOT, blurredOf(`public/openers/tree.${lang}.jpg`));
  const ffmpeg = Bun.spawn(
    [
      "ffmpeg",
      "-y",
      "-loglevel",
      "error",
      "-i",
      file,
      "-vf",
      `scale=iw/${BLURRED_SCALE}:-1,gblur=sigma=${BLUR_SIGMA}`,
      "-q:v",
      "3",
      blurred,
    ],
    { stderr: "inherit" }
  );
  if ((await ffmpeg.exited) !== 0) {
    throw new Error("ffmpeg could not blur the picture.");
  }
  process.stdout.write(`Wrote ${path.relative(ROOT, file)} and its blur\n`);
} finally {
  await app.close();
}
