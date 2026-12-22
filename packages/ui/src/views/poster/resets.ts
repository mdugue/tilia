import { buildOf } from "./design-panel";
import type { PanelSection } from "./design-panel";
import type { PosterKind, PosterPart } from "./layout";
import { DEFAULT_LOOK } from "./look";
import type { PosterLook } from "./look";

/*
 * Which choices of the look stand in which section of the panel, so that
 * a section can be taken back to how it starts, and offers that only
 * while one of its own choices differs.
 */

type LookKey = keyof PosterLook;

const COLOUR_KEYS: readonly LookKey[] = [
  "colouring",
  "palette",
  "period",
  "theme",
  "tone",
];
const TEXT_KEYS: readonly LookKey[] = [
  "credit",
  "font",
  "frame",
  "legend",
  "shortNames",
];

/** The keys behind what a section shows for this kind and part. */
export const lookKeysOf = (
  section: PanelSection,
  kind: PosterKind,
  part: PosterPart,
  card: boolean
): readonly LookKey[] => {
  const build = buildOf(kind, part);
  const keys: Record<PanelSection, readonly LookKey[]> = {
    about: [],
    kin: [],
    scope: [
      "formerPartners",
      "infants",
      "livingYears",
      "stepChildren",
      "unnamed",
      ...(build.deep ? (["generations"] as const) : []),
      ...(build.siblings ? (["otherParents", "siblings"] as const) : []),
    ],
    build: [
      ...(build.boxStyle ? (["boxStyle", "portraits"] as const) : []),
      ...(build.colouring ? (["descent"] as const) : []),
      ...(build.emptyFields ? (["emptyFields"] as const) : []),
      ...(build.families ? (["families"] as const) : []),
      ...(build.fanForm ? (["fanForm"] as const) : []),
      ...(build.stems ? (["arrangement", "bridges", "ties"] as const) : []),
      ...(build.treeForm ? (["bands", "treeForm"] as const) : []),
      ...(build.umfeld ? (["umfeld"] as const) : []),
    ],
    colours: COLOUR_KEYS,
    text: card ? [...TEXT_KEYS, "greeting"] : TEXT_KEYS,
    paper: card
      ? ["folded", "foldMarks", "sheet"]
      : ["grid", "output", "sheet", "wall"],
  };
  return keys[section];
};

/** Whether one of these choices is not as it starts. */
export const lookDiffers = (
  look: PosterLook,
  keys: readonly LookKey[]
): boolean => keys.some((key) => look[key] !== DEFAULT_LOOK[key]);

/** These choices as they start. */
export const startsAs = (keys: readonly LookKey[]): Partial<PosterLook> =>
  Object.fromEntries(keys.map((key) => [key, DEFAULT_LOOK[key]]));

/** Whether anything of the look is not as it starts. */
export const anyDiffers = ({ own, ...look }: PosterLook): boolean =>
  Object.keys(own).length > 0 ||
  Object.entries(look).some(
    ([key, value]) => value !== Reflect.get(DEFAULT_LOOK, key)
  );
