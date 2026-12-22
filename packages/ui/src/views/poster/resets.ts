import { buildOf } from "./design-panel";
import type { PanelSection } from "./design-panel";
import { INCLUDE_KEYS } from "./include";
import type { PosterKind, PosterPart } from "./layout";
import { DEFAULT_LOOK } from "./look";
import type { Format, PosterLook } from "./look";

/*
 * Which choices of the look stand in which section of the panel, so that
 * a section can be taken back to how it starts, and offers that only
 * while one of its own choices differs.
 */

type LookKey = keyof PosterLook;

const COLOUR_KEYS: readonly LookKey[] = [
  "colouring",
  "treeColouring",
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

const PAPER_KEYS: Record<Format, readonly LookKey[]> = {
  card: ["folded", "foldMarks", "sheet"],
  plan: [
    "foldCover",
    "foldGaps",
    "foldGround",
    "foldLives",
    "foldMotif",
    "foldNotes",
    "foldRegister",
    "foldText",
    "output",
    "sheet",
  ],
  poster: ["grid", "output", "sheet", "wall"],
};

/** The keys behind what each section shows for this kind and part. */
export const lookKeysOf = (
  kind: PosterKind,
  part: PosterPart,
  format: Format
): Record<PanelSection, readonly LookKey[]> => {
  const build = buildOf(kind, part);
  return {
    about: [],
    scope: [
      ...INCLUDE_KEYS,
      "livingYears",
      ...(build.deep ? (["generations"] as const) : []),
      ...(build.siblings ? (["otherParents", "siblings"] as const) : []),
    ],
    build: [
      ...(build.boxStyle ? (["bands", "boxStyle", "portraits"] as const) : []),
      ...(build.colouring ? (["descent"] as const) : []),
      ...(build.emptyFields ? (["emptyFields"] as const) : []),
      ...(build.families ? (["families"] as const) : []),
      ...(build.fanForm ? (["fanForm"] as const) : []),
      ...(build.stems ? (["arrangement", "bridges", "ties"] as const) : []),
      ...(build.treeForm ? (["treeForm"] as const) : []),
      ...(build.treeForm && format === "plan" ? (["foldForm"] as const) : []),
      ...(build.umfeld ? (["umfeld"] as const) : []),
    ],
    colours: COLOUR_KEYS,
    text: format === "card" ? [...TEXT_KEYS, "greeting"] : TEXT_KEYS,
    paper: PAPER_KEYS[format],
  };
};

/** Whether one of these choices is not as it starts. */
export const lookDiffers = (
  look: PosterLook,
  keys: readonly LookKey[]
): boolean => keys.some((key) => look[key] !== DEFAULT_LOOK[key]);

/** These choices as they are in `look`. */
export const lookOf = (
  look: PosterLook,
  keys: readonly LookKey[]
): Partial<PosterLook> =>
  Object.fromEntries(keys.map((key) => [key, look[key]]));

/** These choices as they start. */
export const startsAs = (keys: readonly LookKey[]): Partial<PosterLook> =>
  lookOf(DEFAULT_LOOK, keys);

/** Whether anything of the look is not as it starts. */
export const anyDiffers = ({ own, ...look }: PosterLook): boolean =>
  Object.keys(own).length > 0 ||
  Object.entries(look).some(
    ([key, value]) => value !== Reflect.get(DEFAULT_LOOK, key)
  );
