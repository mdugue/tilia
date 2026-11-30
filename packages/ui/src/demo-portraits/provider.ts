import type { PortraitAsset, PortraitProvider } from "@tilia/core";

import { DEMO_PORTRAIT_SIZE, DEMO_PORTRAITS } from "./manifest";

/*
 * Hands the bundled portrait pictures to the demo generators. The bundler
 * emits every file of `./images` as an asset of its own (the template URL
 * below is how Vite is told about them), so nothing is inlined into the
 * script, and a picture is only fetched when a demo project is created.
 */

const EXTENSION = ".jpg";

const assets: PortraitAsset[] = DEMO_PORTRAITS.map((portrait) => ({
  ageGroup: portrait.ageGroup,
  credit: portrait.credit,
  fromYear: portrait.fromYear,
  height: DEMO_PORTRAIT_SIZE,
  id: `${portrait.name}${EXTENSION}`,
  mimeType: "image/jpeg",
  sex: portrait.sex,
  toYear: portrait.toYear,
  width: DEMO_PORTRAIT_SIZE,
}));

const known = new Set(assets.map((asset) => asset.id));

export const demoPortraitUrl = (name: string): string =>
  // oxlint-disable-next-line unicorn/relative-url-style -- Vite only turns template URLs into assets when they start with "./"
  new URL(`./images/${name}.jpg`, import.meta.url).href;

/**
 * The portraits of the demo projects. A picture that cannot be fetched
 * (offline without a cached copy) rejects, and the generator then keeps its
 * drawn portrait for the persons concerned.
 */
export const demoPortraitProvider = (): PortraitProvider => ({
  list: assets,
  load: async (asset) => {
    if (!known.has(asset.id)) {
      throw new Error(`Unknown demo portrait ${asset.id}`);
    }
    const response = await fetch(
      demoPortraitUrl(asset.id.slice(0, -EXTENSION.length))
    );
    if (!response.ok) {
      throw new Error(`Demo portrait ${asset.id}: HTTP ${response.status}`);
    }
    return new Uint8Array(await response.arrayBuffer());
  },
});
