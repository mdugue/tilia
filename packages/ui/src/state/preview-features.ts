import { createLocalStorage } from "@ui-sdk/core";
import { create } from "zustand";

/**
 * Preview features (D-91): parts of the app that are in `main` but not yet
 * finished. They stay hidden until someone switches them on under
 * Einstellungen → Vorschau-Funktionen; the choice is kept on this device
 * only and is not part of a project.
 *
 * To put a feature behind a switch:
 * 1. add its id here (the settings list them in this order),
 * 2. write its name and one sentence in `settings:preview.features.<id>`
 *    (`label`, `hint`) in all five languages,
 * 3. ask `usePreviewFeature(id)` in a component, or `previewFeatureOn(id)`
 *    outside React (routes, menus, the palette), wherever the feature shows.
 *
 * When it is finished or dropped, delete the id: TypeScript then names every
 * place that still asks for it, and `preview-features.test.ts` the texts.
 * A choice someone stored for an id that is gone is ignored.
 */
export const PREVIEW_FEATURES = [] as const satisfies readonly string[];

export type PreviewFeature = (typeof PREVIEW_FEATURES)[number];

const storage = createLocalStorage("urahn.preview-features");

/**
 * The features switched on in a stored value, in the order of `known`.
 * Anything else (an id no longer known, a broken value) is left out.
 */
export const switchedOnIn = <Id extends string>(
  raw: string | null,
  known: readonly Id[]
): Id[] => {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return known.filter((id) => parsed.includes(id));
  } catch {
    return [];
  }
};

/** The features switched on once `feature` is switched on or off. */
export const withSwitch = <Id extends string>(
  on: readonly Id[],
  known: readonly Id[],
  feature: Id,
  value: boolean
): Id[] => known.filter((id) => (id === feature ? value : on.includes(id)));

interface PreviewState {
  on: readonly PreviewFeature[];
}

const usePreviewState = create<PreviewState>(() => ({
  on: switchedOnIn(storage.get(), PREVIEW_FEATURES),
}));

/** Whether a preview feature is switched on; re-renders when it changes. */
export const usePreviewFeature = (feature: PreviewFeature): boolean =>
  usePreviewState((state) => state.on.includes(feature));

/** The same, outside React. */
export const previewFeatureOn = (feature: PreviewFeature): boolean =>
  usePreviewState.getState().on.includes(feature);

export const setPreviewFeature = (
  feature: PreviewFeature,
  value: boolean
): void => {
  const on = withSwitch(
    usePreviewState.getState().on,
    PREVIEW_FEATURES,
    feature,
    value
  );
  usePreviewState.setState({ on });
  storage.set(JSON.stringify(on));
};

/** A switch flipped in another tab reaches this one. Started once in `App`. */
export const watchPreviewFeatures = (): (() => void) =>
  storage.subscribe((raw) => {
    usePreviewState.setState({ on: switchedOnIn(raw, PREVIEW_FEATURES) });
  });
