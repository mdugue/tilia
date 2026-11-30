import type { Sex } from "../../schema";
import type { Rng } from "../kit/prng";

/*
 * A drawn bust: shoulders, head, hair and a few era-typical details. One
 * figure is used for portraits and, smaller, for wedding and group photos.
 * Local coordinates: the head centre is (0, 0), the bust spans about
 * x -62..62 and y -60..110.
 */

export type Tone = "sepia" | "grey" | "colour";

export interface Palette {
  skin: readonly string[];
  hair: readonly string[];
  greyHair: string;
  clothes: readonly string[];
  light: string;
  ink: string;
}

export const PALETTES: Record<Tone, Palette> = {
  colour: {
    clothes: ["#2f4b6e", "#7a2f3a", "#3f6b4f", "#5b4a7a", "#8a6a2f", "#444"],
    greyHair: "#cfcfcf",
    hair: ["#3b2a1a", "#7a5230", "#c9a35a", "#161616", "#8c3b1f"],
    ink: "#2a2018",
    light: "#f4f1ea",
    skin: ["#f0c9a5", "#e2b08a", "#f5d6b8", "#c98f68"],
  },
  grey: {
    clothes: ["#2e2e2e", "#4a4a4a", "#666", "#1f1f1f"],
    greyHair: "#e4e4e4",
    hair: ["#242424", "#4d4d4d", "#777", "#151515"],
    ink: "#1c1c1c",
    light: "#ececec",
    skin: ["#d2d2d2", "#c4c4c4", "#dcdcdc"],
  },
  sepia: {
    clothes: ["#3d2c1e", "#54402c", "#2e2117", "#6a533b"],
    greyHair: "#c9bca3",
    hair: ["#3a2a1c", "#5a4330", "#7b6247", "#241a11"],
    ink: "#2b1e12",
    light: "#eadfc8",
    skin: ["#d8c4a2", "#cdb690", "#e0cfb0"],
  },
};

export interface FigureSpec {
  sex: Sex;
  /** Age in years at the time of the picture. */
  age: number;
  /** Year of the picture, for fashion. */
  year: number;
  tone: Tone;
  rng: Rng;
  veil?: boolean;
}

const OLD_AGE = 58;
const CHILD_AGE = 13;
const BEARD_ERA = [1840, 1920] as const;
const HAT_UNTIL = 1930;
const BONNET_UNTIL = 1900;
const GLASSES_FROM = 1880;

const SHOULDERS = "M-62 110Q-60 52-22 42L22 42Q60 52 62 110Z";
const FRINGE = "M-26-6Q-24-36 0-36Q24-36 26-6Q14-22 0-22Q-14-22-26-6Z";
const SIDE_PART = "M-26-4Q-26-38 2-36Q26-34 26-4Q20-24-6-24Q-18-22-26-4Z";
const FULL_BEARD = "M-23 4Q-21 34 0 39Q21 34 23 4Q11 21 0 21Q-11 21-23 4Z";
const MOUSTACHE = "M-10 11Q0 5 10 11Q0 15-10 11Z";
const BONNET = "M-31 4Q-36-46 0-46Q36-46 31 4Q26-30 0-32Q-26-30-31 4Z";
const VEIL = "M-34 60Q-44-52 0-50Q44-52 34 60Q30-20 0-30Q-30-20-34 60Z";

const beardOf = (spec: FigureSpec, hair: string): string => {
  const { age, rng, sex, year } = spec;
  const inFashion = year >= BEARD_ERA[0] && year < BEARD_ERA[1];
  if (sex !== "M" || age < 22 || !rng.chance(inFashion ? 0.6 : 0.15)) {
    return "";
  }
  return `<path d="${rng.chance(0.5) ? FULL_BEARD : MOUSTACHE}" fill="${hair}"/>`;
};

const headwearOf = (spec: FigureSpec, palette: Palette): string => {
  const { age, rng, sex, veil, year } = spec;
  if (veil) {
    return `<path d="${VEIL}" fill="${palette.light}" opacity=".85"/>`;
  }
  if (age < CHILD_AGE) {
    return "";
  }
  if (sex === "F" && year < BONNET_UNTIL && rng.chance(0.45)) {
    return `<path d="${BONNET}" fill="${palette.light}"/>`;
  }
  if (sex === "M" && year < HAT_UNTIL && rng.chance(0.22)) {
    const [dark = "#222"] = palette.clothes;
    return `<path d="M-32-28H32V-34H22V-56H-22V-34H-32Z" fill="${dark}"/>`;
  }
  return "";
};

const hairOf = (
  spec: FigureSpec,
  hair: string
): { back: string; front: string } => {
  const { age, rng, sex } = spec;
  const isBald = sex === "M" && age > OLD_AGE - 8 && rng.chance(0.35);
  if (isBald) {
    return {
      back: `<path d="M-27-2Q-30 14-24 20L-22 2ZM27-2Q30 14 24 20L22 2Z" fill="${hair}"/>`,
      front: "",
    };
  }
  const front = `<path d="${rng.chance(0.5) ? FRINGE : SIDE_PART}" fill="${hair}"/>`;
  if (sex === "M") {
    return {
      back: `<ellipse cy="-8" rx="28" ry="30" fill="${hair}"/>`,
      front,
    };
  }
  const bun = rng.chance(0.5) ? `<circle cy="-38" r="12" fill="${hair}"/>` : "";
  return {
    back: `<ellipse cy="4" rx="32" ry="${age < CHILD_AGE ? 36 : 42}" fill="${hair}"/>${bun}`,
    front,
  };
};

const faceOf = (spec: FigureSpec, palette: Palette): string => {
  const { age, rng, year } = spec;
  const { ink } = palette;
  const smile = spec.tone === "colour" ? 19 : 16;
  const glasses =
    age > 48 && year >= GLASSES_FROM && rng.chance(0.4)
      ? `<g fill="none" stroke="${ink}" stroke-width="1.2"><circle cx="-10" cy="-2" r="6"/><circle cx="10" cy="-2" r="6"/><path d="M-4-2H4"/></g>`
      : "";
  return `<g fill="${ink}"><circle cx="-10" cy="-2" r="2"/><circle cx="10" cy="-2" r="2"/></g><path d="M0 2L-2 9H2M-7 14Q0 ${smile} 7 14" fill="none" stroke="${ink}" stroke-width="1.2" opacity=".6"/>${glasses}`;
};

const collarOf = (spec: FigureSpec, palette: Palette): string =>
  spec.sex === "M"
    ? `<path d="M-13 42L0 64L13 42Z" fill="${palette.light}"/>`
    : `<path d="M-16 44Q0 58 16 44" fill="none" stroke="${palette.light}" stroke-width="3"/>`;

/** The markup of one bust, placed at (x, y) and scaled. */
export const drawFigure = (
  spec: FigureSpec,
  x: number,
  y: number,
  scale: number
): string => {
  const { age, rng } = spec;
  const palette = PALETTES[spec.tone];
  const skin = rng.pick(palette.skin);
  const hair = age > OLD_AGE ? palette.greyHair : rng.pick(palette.hair);
  const clothes = spec.veil ? palette.light : rng.pick(palette.clothes);
  const parts = hairOf(spec, hair);
  const head =
    age < CHILD_AGE
      ? `<ellipse rx="25" ry="28" fill="${skin}"/>`
      : `<ellipse rx="26" ry="32" fill="${skin}"/>`;
  const body = [
    parts.back,
    `<path d="${SHOULDERS}" fill="${clothes}"/>`,
    `<rect x="-10" y="22" width="20" height="26" fill="${skin}"/>`,
    collarOf(spec, palette),
    head,
    parts.front,
    faceOf(spec, palette),
    beardOf(spec, hair),
    headwearOf(spec, palette),
  ].join("");
  return `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
};

/** Half-width and extents of the part of a figure a face tag should cover. */
export const FIGURE_BOX = { bottom: 60, halfWidth: 40, top: 56 } as const;

/** The style of picture a year calls for. */
export const toneOf = (year: number): Tone => {
  if (year < 1900) {
    return "sepia";
  }
  return year < 1962 ? "grey" : "colour";
};
