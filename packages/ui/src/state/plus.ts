/**
 * Urahn Plus (D-131): the parts of the app that will be paid for later.
 *
 * What is free and what belongs to Plus is decided here, feature by
 * feature, not as one "version": a key bought on urahn.app, a store
 * purchase or a subscription all grant the same list, so the model of
 * payment can change without touching a view. While Urahn is in beta
 * every feature is granted to everyone; the views already mark what is
 * Plus, so nobody is surprised when the price comes.
 *
 * The promise made in the settings and on urahn.app: what is used today
 * without a Plus mark stays free. A feature joins this list only when it
 * is new, never when it was free before.
 *
 * To make a part Plus:
 * 1. add its id here,
 * 2. show `<PlusMark />` beside the choice that needs it,
 * 3. ask `hasPlus(id)` where the choice takes effect.
 */
export const PLUS_FEATURES = [
  /** A poster larger than A4: A3 and up, for the wall or a print shop. */
  "poster-large",
  /** A poster cut onto several sheets, or prepared for a print shop. */
  "poster-sheets",
  /** A poster or card without "urahn.app" in its corner. */
  "poster-no-credit",
  /** The squares and the name register of a poster. */
  "poster-register",
] as const satisfies readonly string[];

export type PlusFeature = (typeof PLUS_FEATURES)[number];

/**
 * Whether Plus is given away: true for the whole beta. Selling Plus means
 * setting this to false and granting features from a checked key.
 */
export const PLUS_FREE_IN_BETA = true;

/** Features granted on this device, besides the beta's. None are sold yet. */
const granted = new Set<PlusFeature>();

/** Whether a Plus feature may be used here. */
export const hasPlus = (feature: PlusFeature): boolean =>
  PLUS_FREE_IN_BETA || granted.has(feature);
