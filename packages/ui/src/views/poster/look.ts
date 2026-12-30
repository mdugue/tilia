import { createLocalStorage } from "@ui-sdk/core";
import type { NameStyle } from "@urahn/core";

import { storedRecord } from "../../lib/stored";
import { useRoute } from "../../state/router";
import type { PosterStep, Route } from "../../state/router";
import { STORAGE_KEYS } from "../../state/storage-keys";
import { ARRANGEMENTS } from "./arrange";
import type { Arrangement } from "./arrange";
import { FONT_NAMES, THEME_NAMES } from "./art";
import type { PosterFont, PosterTheme } from "./art";
import { COVER_GROUNDS, COVER_MOTIFS } from "./back-parts";
import type { CoverGround, CoverMotif } from "./back-parts";
import { DEFAULT_TONE, POSTER_PALETTES } from "./colours";
import type { PosterPalette } from "./colours";
import { FAN_FORMS } from "./fan";
import type { FanForm } from "./fan";
import { FOLD_TEXTS } from "./fold";
import type { FoldText } from "./fold";
import { POSTER_KINDS, POSTER_PARTS } from "./kinds";
import type { PosterKind, PosterPart } from "./kinds";
import { SIBLING_MODES, TREE_FORMS, BOX_STYLES } from "./layout";
import type { BoxStyle, SiblingMode, TreeForm } from "./layout";
import { OUTPUTS, SHEET_SIDES } from "./paper";
import type { Output, SheetSide } from "./paper";
import { POSTER_PERIODS } from "./periods";
import type { PosterPeriod } from "./periods";
import { DESCENTS } from "./rings";
import type { Descent } from "./rings";
import { useSlot } from "./slot";
import type { Slot } from "./slot";
import { SUN_COLOURINGS } from "./sun";
import type { SunColouring } from "./sun";

/**
 * The side a kind's sheet stands on: a fan stays upright unless turned by
 * hand, since a sheet that turns by itself surprises; the other kinds take
 * whichever side lets them be larger.
 */
export const sideOf = (kind: PosterKind, side: SheetSide): SheetSide =>
  kind === "fan" && side === "auto" ? "upright" : side;

/** How a poster looks, kept for the next one on this device. */
export interface PosterLook {
  theme: PosterTheme;
  font: PosterFont;
  palette: PosterPalette;
  colouring: SunColouring;
  /** The same for a tree of everyone: families there are told apart best by their name. */
  treeColouring: SunColouring;
  /** Periods of birth for the colouring "born": by the family's span, or chosen. */
  period: PosterPeriod;
  /** Stems follow the father or the mother. */
  descent: Descent;
  /** How the stems are laid on the sheet. */
  arrangement: Arrangement;
  /** Lines from a parent to the fan their children stand in. */
  bridges: boolean;
  /** Dotted lines for godparents, witnesses and ties between fans. */
  ties: boolean;
  /** Fan: a ring around it with the person's circle (godparents, friends). */
  umfeld: boolean;
  /** Fan: centred, tight, turned to the side or from a corner. */
  fanForm: FanForm;
  /** A hairline around the sheet. */
  frame: boolean;
  /** The sheet upright, across, or whichever lets the drawing be larger. */
  sheet: SheetSide;
  /** Who comes on besides the line of blood. */
  formerPartners: boolean;
  stepChildren: boolean;
  infants: boolean;
  unnamed: boolean;
  /** The years of the living; off, only their name is printed. */
  livingYears: boolean;
  /** Tree: the person's brothers and sisters beside them. */
  siblings: SiblingMode;
  otherParents: boolean;
  /** Tree: how the generations lie on the sheet. */
  treeForm: TreeForm;
  /** Folded plan: the form that suits the sheet best, or one of them. */
  foldForm: TreeForm | "auto";
  /** Folded plan: how large its names are at least. */
  foldText: FoldText;
  /** Folded plan: what its back carries. */
  foldCover: boolean;
  /** Folded plan: what its cover shows beside the title, and on which ground. */
  foldMotif: CoverMotif;
  foldGround: CoverGround;
  foldRegister: boolean;
  /** Whose parents are missing, with lines to fill in. */
  foldGaps: boolean;
  /** The lives of the dead in a few facts. */
  foldLives: boolean;
  /** Ruled panels to write on. */
  foldNotes: boolean;
  /** Tree: boxes filled with their colour, ringed in it, or names alone. */
  boxStyle: BoxStyle;
  /** Tree: every other generation laid on a faint band. */
  bands: boolean;
  /** Tree: each person's portrait at the head of their box. */
  portraits: boolean;
  generations: number;
  /** Squares and a name register. */
  grid: boolean;
  /** In one sheet, for a print shop, or on A4 or A3 sheets. */
  output: Output;
  /** The address of Urahn, small in a corner of the sheet. */
  credit: boolean;
  /** What the colours stand for, named on the poster. */
  legend: boolean;
  /** The title on the poster; without it the drawing takes its room. */
  titled: boolean;
  /** On a fan, the children of a couple under both parents. */
  families: boolean;
  /** On a fan, the fields of ancestors no one knows yet, left empty. */
  emptyFields: boolean;
  /** A card's greeting; empty for the one of the season. */
  greeting: string;
  /** A card folded from an A4 sheet; otherwise the front alone, in A5. */
  folded: boolean;
  /** Short marks at the ends of a folded card's fold. */
  foldMarks: boolean;
  /** Names in full, or the name a person went by with the surname. */
  shortNames: boolean;
  /** Colours chosen for groups, by the group's name in the legend. */
  own: Readonly<Record<string, string>>;
  /** The one colour of the palette "mono", in shades. */
  tone: string;
}

export const DEFAULT_LOOK: PosterLook = {
  arrangement: "fill",
  bridges: true,
  ties: false,
  umfeld: false,
  fanForm: "tight",
  frame: false,
  sheet: "auto",
  formerPartners: false,
  stepChildren: false,
  infants: true,
  unnamed: false,
  livingYears: true,
  siblings: "all",
  otherParents: true,
  output: "sheet",
  treeForm: "staggered",
  boxStyle: "filled",
  bands: true,
  portraits: false,
  colouring: "origin",
  treeColouring: "stem",
  credit: true,
  descent: "father",
  families: false,
  emptyFields: true,
  folded: true,
  foldCover: true,
  foldForm: "auto",
  foldGaps: false,
  foldGround: "deep",
  foldLives: false,
  foldMotif: "plan",
  foldNotes: false,
  foldRegister: true,
  foldText: "easy",
  foldMarks: true,
  font: "classic",
  generations: 4,
  greeting: "",
  legend: true,
  titled: true,
  grid: false,
  own: {},
  palette: "earth",
  period: "auto",
  shortNames: false,
  theme: "parchment",
  tone: DEFAULT_TONE,
};

export const GENERATIONS = [3, 4, 5, 6, 7, 8, 10] as const;

/** The look of every poster that belongs to no design. */
export const lookSlot: Slot = createLocalStorage("urahn.posterLook");

const wallSlot: Slot = createLocalStorage(STORAGE_KEYS.posterWall);

/**
 * Whether the export step shows the poster framed on a wall: a way to look
 * at it, no part of how it is made.
 */
export const useWall = (): [boolean, (next: boolean) => void] => {
  const [wall, change] = useSlot(wallSlot, (raw) => raw === "true");
  return [
    wall,
    (next) => {
      change(() => next);
    },
  ];
};

const oneOf = <T extends string | number>(
  value: unknown,
  allowed: readonly T[],
  fallback: T
): T => allowed.find((item) => item === value) ?? fallback;

const HEX = /^#[\da-f]{6}$/iu;

/** A stored colour, if it is one. */
const colourOf = (value: unknown): string | null =>
  typeof value === "string" && HEX.test(value) ? value : null;

/** The colours of their own that a stored look names, as far as they are colours. */
const ownHues = (value: unknown): Record<string, string> => {
  const own: Record<string, string> = {};
  if (typeof value !== "object" || value === null) {
    return own;
  }
  for (const [label, hue] of Object.entries(value)) {
    const colour = colourOf(hue);
    if (colour) {
      own[label] = colour;
    }
  }
  return own;
};

const textOf = (value: unknown): string =>
  typeof value === "string" ? value : "";

/** A stored look; what it does not say, or says wrongly, is as it starts. */
export const lookFrom = (stored: Record<string, unknown>): PosterLook => {
  const field = (key: keyof PosterLook): unknown => stored[key];
  return {
    arrangement: oneOf(
      field("arrangement"),
      ARRANGEMENTS,
      DEFAULT_LOOK.arrangement
    ),
    bridges: field("bridges") !== false,
    ties: field("ties") === true,
    umfeld: field("umfeld") === true,
    fanForm: oneOf(field("fanForm"), FAN_FORMS, DEFAULT_LOOK.fanForm),
    frame: field("frame") === true,
    sheet: oneOf(field("sheet"), SHEET_SIDES, DEFAULT_LOOK.sheet),
    formerPartners: field("formerPartners") === true,
    stepChildren: field("stepChildren") === true,
    infants: field("infants") !== false,
    unnamed: field("unnamed") === true,
    livingYears: field("livingYears") !== false,
    siblings: oneOf(field("siblings"), SIBLING_MODES, DEFAULT_LOOK.siblings),
    otherParents: field("otherParents") !== false,
    treeForm: oneOf(field("treeForm"), TREE_FORMS, DEFAULT_LOOK.treeForm),
    foldCover: field("foldCover") !== false,
    foldForm: oneOf(
      field("foldForm"),
      ["auto", ...TREE_FORMS] as const,
      DEFAULT_LOOK.foldForm
    ),
    foldGaps: field("foldGaps") === true,
    foldGround: oneOf(
      field("foldGround"),
      COVER_GROUNDS,
      DEFAULT_LOOK.foldGround
    ),
    foldMotif: oneOf(field("foldMotif"), COVER_MOTIFS, DEFAULT_LOOK.foldMotif),
    foldLives: field("foldLives") === true,
    foldNotes: field("foldNotes") === true,
    foldRegister: field("foldRegister") !== false,
    foldText: oneOf(field("foldText"), FOLD_TEXTS, DEFAULT_LOOK.foldText),
    boxStyle: oneOf(field("boxStyle"), BOX_STYLES, DEFAULT_LOOK.boxStyle),
    bands: field("bands") !== false,
    portraits: field("portraits") === true,
    colouring: oneOf(
      field("colouring"),
      SUN_COLOURINGS,
      DEFAULT_LOOK.colouring
    ),
    treeColouring: oneOf(
      field("treeColouring"),
      SUN_COLOURINGS,
      DEFAULT_LOOK.treeColouring
    ),
    credit: field("credit") !== false,
    period: oneOf(field("period"), POSTER_PERIODS, DEFAULT_LOOK.period),
    families: field("families") === true,
    emptyFields: field("emptyFields") !== false,
    folded: field("folded") !== false,
    foldMarks: field("foldMarks") !== false,
    legend: field("legend") !== false,
    titled: field("titled") !== false,
    descent: oneOf(field("descent"), DESCENTS, DEFAULT_LOOK.descent),
    font: oneOf(field("font"), FONT_NAMES, DEFAULT_LOOK.font),
    generations: oneOf(
      field("generations"),
      GENERATIONS,
      DEFAULT_LOOK.generations
    ),
    greeting: textOf(field("greeting")),
    grid: field("grid") === true,
    own: ownHues(field("own")),
    output: oneOf(field("output"), OUTPUTS, DEFAULT_LOOK.output),
    palette: oneOf(field("palette"), POSTER_PALETTES, DEFAULT_LOOK.palette),
    shortNames: field("shortNames") === true,
    theme: oneOf(field("theme"), THEME_NAMES, DEFAULT_LOOK.theme),
    tone: colourOf(field("tone")) ?? DEFAULT_LOOK.tone,
  };
};

const parseLook = (raw: string | null | undefined): PosterLook =>
  lookFrom(storedRecord(raw));

/** The look of the poster, as it was left last time. */
export const usePosterLook = (
  slot: Slot = lookSlot
): [PosterLook, (change: Partial<PosterLook>) => void] => {
  const [look, update] = useSlot(slot, parseLook);
  const change = (next: Partial<PosterLook>): void => {
    update((before) => ({ ...before, ...next }));
  };
  return [look, change];
};

/** How names are written on a poster. */
export const nameStyleOf = ({ shortNames }: PosterLook): NameStyle =>
  shortNames ? "short" : "full";

/** Which of the two choices of what the colours stand for a kind keeps. */
export const colouringKeyOf = (
  kind: PosterKind
): "colouring" | "treeColouring" =>
  kind === "tree" ? "treeColouring" : "colouring";

/** Whose line a kind follows: only the timeline can follow both parents alike. */
export const descentOf = (kind: PosterKind, descent: Descent): Descent =>
  kind !== "timeline" && descent === "both" ? "father" : descent;

/** What can be made: a poster, a plan folded like a road map, or a card. */
export const FORMATS = ["poster", "plan", "card"] as const;
export type Format = (typeof FORMATS)[number];

/** Whether a person is only marked on the poster, which may also be no one. */
export const marksSomeone = (kind: PosterKind, part: PosterPart) =>
  kind === "stems" || (kind === "timeline" && part === "everyone");

/** Whether the person's own partners are drawn: not on a descendants' timeline. */
export const drawsPartners = (kind: PosterKind, part: PosterPart): boolean =>
  part !== "ancestors" && !(kind === "timeline" && part === "descendants");

/**
 * Whether a degree of kinship can be chosen: it means nothing where
 * everyone is drawn anyway, or where no one is in the middle.
 */
export const reachOffered = (
  kind: PosterKind,
  part: PosterPart,
  plain: boolean
): boolean => (part !== "everyone" || kind === "stems") && !plain;

/** What a poster's address asks for, as far as it can be shown. */
export interface PosterShown {
  format: Format;
  kind: PosterKind;
  part: PosterPart;
  step: PosterStep | undefined;
  plain: boolean;
}

/** What an address asks the poster to show, as far as it can be shown. */
export const posterShownOf = (route: Route): PosterShown => {
  const poster = route.view === "poster" ? route : null;
  const kind = oneOf(poster?.kind, POSTER_KINDS, "tree");
  const parts = POSTER_PARTS[kind];
  const part = oneOf(poster?.part, parts, parts[0] ?? "ancestors");
  return {
    format: oneOf(poster?.format, FORMATS, "poster"),
    kind,
    part,
    // Only the stems and a timeline of everyone mark someone without being
    // about them.
    plain: marksSomeone(kind, part) && poster?.plain === true,
    step: poster?.step,
  };
};

/** Whether the address is where "Gestalten" begins: no kind chosen yet, no step. */
export const isPosterStart = (route: Route): boolean =>
  route.view === "poster" && !(route.kind || route.step);

/** What the address asks the poster to show, as far as it can be shown. */
export const usePosterRoute = (): PosterShown => posterShownOf(useRoute());
