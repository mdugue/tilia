import { createLocalStorage, createPreference } from "@ui-sdk/core";
import { usePreference } from "@ui-sdk/react/preferences";
import { useSyncExternalStore } from "react";

import { previewFeatureKey } from "./storage-keys";

/**
 * Preview features (D-91): parts of the app that are in `main` but not yet
 * finished. They stay hidden until someone switches them on under
 * Einstellungen → Vorschau-Funktionen; the choice is kept on this device
 * only and is not part of a project.
 *
 * To put a feature behind a switch:
 * 1. add its id here, in kebab-case (the settings list them in this order),
 * 2. write its name and one sentence in `settings:preview.features.<id>`
 *    (`label`, `hint`) in all five languages,
 * 3. ask `usePreviewFeature(id)` in a component, or `previewFeatureOn(id)`
 *    outside React (routes, menus, the palette), wherever the feature shows.
 *
 * When it is finished or dropped, delete the id: TypeScript then names every
 * place that still asks for it, and `preview-features.test.ts` the texts.
 */
export const PREVIEW_FEATURES = [
  "gestalten",
  "zusammenfuehren",
] as const satisfies readonly string[];

export type PreviewFeature = (typeof PREVIEW_FEATURES)[number];

/** The words of a feature in the settings. */
export interface PreviewTexts {
  hint: string;
  label: string;
}

/**
 * The attribute is required by ui-sdk; it is not put on the page, since
 * these switches are not handed to `Preferences`, so CSS cannot ask for it.
 */
const switchFor = (feature: string) =>
  createPreference({
    attribute: `data-preview-${feature}`,
    defaultValue: "off",
    storage: createLocalStorage(previewFeatureKey(feature)),
    values: ["on", "off"],
  });

export type PreviewSwitch = ReturnType<typeof switchFor>;

const switches = new Map<string, PreviewSwitch>();

const keepListening = (): void => {
  // Nothing to do: being subscribed is the point.
};

/**
 * A feature's switch: a preference like those in `settings.ts`, so it is
 * kept, read back and heard from other tabs the same way.
 */
export const previewSwitch = (feature: PreviewFeature): PreviewSwitch => {
  const known = switches.get(feature);
  if (known) {
    return known;
  }
  const created = switchFor(feature);
  // A preference hears other tabs only while it has a listener. This one
  // stays, so `previewFeatureOn` is current even where no component asks.
  created.subscribe(keepListening);
  switches.set(feature, created);
  return created;
};

/** Whether a preview feature is switched on; re-renders when it changes. */
export const usePreviewFeature = (feature: PreviewFeature): boolean =>
  usePreference(previewSwitch(feature)).value === "on";

/** The same, outside React. */
export const previewFeatureOn = (feature: PreviewFeature): boolean =>
  previewSwitch(feature).get().value === "on";

/** Calls `listener` whenever any preview feature is switched. */
export const subscribePreviewFeatures = (
  listener: () => void
): (() => void) => {
  const stops = PREVIEW_FEATURES.map((feature) =>
    previewSwitch(feature).subscribe(listener)
  );
  return () => {
    for (const stop of stops) {
      stop();
    }
  };
};

const featuresOn = (): string =>
  PREVIEW_FEATURES.filter(previewFeatureOn).join(" ");

/**
 * Renders a component anew whenever any preview feature is switched, for
 * one that asks `previewFeatureOn` about features it does not name.
 */
export const usePreviewFeatures = (): void => {
  useSyncExternalStore(subscribePreviewFeatures, featuresOn);
};
