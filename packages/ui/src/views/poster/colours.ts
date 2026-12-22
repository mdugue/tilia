import { GUESSED_LETTER } from "./metrics";

/**
 * The colours of groups on a poster (places, lines, branches), in sets to
 * choose from. Like the themes they belong to the paper, not to the app;
 * each is mixed towards the colour of a field, so they suit every theme.
 */
export const PALETTES = {
  earth: [
    "#3b6ea8",
    "#c0703a",
    "#2f8f8a",
    "#b84a5a",
    "#5a9a5a",
    "#7a62b0",
    "#8a7a2a",
    "#4a8fb8",
  ],
  vivid: [
    "#1f5fbf",
    "#e0571b",
    "#0f9488",
    "#c42b4a",
    "#3d9a35",
    "#7b3fc4",
    "#c99a06",
    "#0b84c6",
  ],
  cool: [
    "#2f5d8a",
    "#2f8f8a",
    "#5a6fb5",
    "#3f7f5f",
    "#6a5a9e",
    "#4a9bb5",
    "#5f8a3a",
    "#8a5a9e",
  ],
  warm: [
    "#b5542f",
    "#c98a2b",
    "#a8323e",
    "#d0703a",
    "#8a4a2a",
    "#b8862f",
    "#c45a5a",
    "#7a5a2a",
  ],
} as const satisfies Record<string, readonly string[]>;
type SetPalette = keyof typeof PALETTES;
/** A set of colours, or "mono": shades of one colour the user picks. */
export type PosterPalette = SetPalette | "mono";
export const POSTER_PALETTES: readonly PosterPalette[] = [
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the keys of a const object are its key type
  ...(Object.keys(PALETTES) as SetPalette[]),
  "mono",
];

/** The colour a one-colour poster starts with: the green of a forest. */
export const DEFAULT_TONE = "#2f6b4a";

const OTHER_HUE = "#8c8577";

/** The group of everything unknown (no place, no stem): always grey. */
export const OTHER = -1;

/** The colour of each group, by its index, and of `OTHER` last. */
export type Hues = readonly string[];

const channels = (hex: string): [number, number, number] => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16),
];

/** Channels from 0 to 255 as a colour, each rounded and held to its range. */
const toHex = (parts: readonly number[]): string =>
  `#${parts
    .map((part) =>
      Math.round(Math.min(Math.max(part, 0), 255))
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`;

/** `hex` mixed with `towards`; `share` 0 is `hex`, 1 is `towards`. */
export const mix = (hex: string, towards: string, share: number): string => {
  const from = channels(hex);
  const to = channels(towards);
  return toHex(
    from.map((value, index) => value + ((to[index] ?? value) - value) * share)
  );
};

/** A channel from 0 to 255 as linear light from 0 to 1. */
const linear = (value: number): number => {
  const share = value / 255;
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
};

/** Linear light from 0 to 1 as a channel from 0 to 255. */
const gamma = (value: number): number =>
  255 *
  (value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055);

/** Lightness, chroma and hue (radians) in OKLCH, where mixing keeps colours bright. */
const oklch = (hex: string): [number, number, number] => {
  const [r8, g8, b8] = channels(hex);
  const [red, green, blue] = [linear(r8), linear(g8), linear(b8)];
  const l = Math.cbrt(
    0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue
  );
  const m = Math.cbrt(
    0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue
  );
  const s = Math.cbrt(
    0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue
  );
  const light = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const b = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [light, Math.hypot(a, b), Math.atan2(b, a)];
};

const fromOklch = (light: number, chroma: number, hue: number): string => {
  const a = chroma * Math.cos(hue);
  const b = chroma * Math.sin(hue);
  const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const parts = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return toHex(parts.map(gamma));
};

/**
 * The colour halfway between two others on the colour wheel, as bright as
 * they are: blue and orange give a clear green or rose, not the grey a mix
 * of their light would.
 */
export const blend = (first: string, second: string): string => {
  const [lightA, chromaA, hueA] = oklch(first);
  const [lightB, chromaB, hueB] = oklch(second);
  // The shorter way round the wheel.
  const turn = Math.atan2(Math.sin(hueB - hueA), Math.cos(hueB - hueA));
  return fromOklch(
    (lightA + lightB) / 2,
    (chromaA + chromaB) / 2,
    hueA + turn / 2
  );
};

const sectorOf = (
  [red, green, blue]: readonly [number, number, number],
  high: number,
  range: number
): number => {
  if (high === red) {
    return ((green - blue) / range + 6) % 6;
  }
  if (high === green) {
    return (blue - red) / range + 2;
  }
  return (red - green) / range + 4;
};

/** Hue in degrees, saturation and lightness from 0 to 1. */
const hsl = (hex: string): [number, number, number] => {
  const [red, green, blue] = channels(hex);
  const parts = [red / 255, green / 255, blue / 255] as const;
  const high = Math.max(...parts);
  const low = Math.min(...parts);
  const light = (high + low) / 2;
  const range = high - low;
  if (range === 0) {
    return [0, 0, light];
  }
  const saturation = range / (1 - Math.abs(2 * light - 1));
  return [sectorOf(parts, high, range) * 60, saturation, light];
};

const fromHsl = (hue: number, saturation: number, light: number): string => {
  const chroma = (1 - Math.abs(2 * light - 1)) * saturation;
  const channel = (offset: number) => {
    const turn = (offset + hue / 30) % 12;
    const value =
      light - (chroma / 2) * Math.max(-1, Math.min(turn - 3, 9 - turn, 1));
    return value * 255;
  };
  return toHex([channel(0), channel(8), channel(4)]);
};

/** How far each further round of colours turns from the set and lightens. */
const ROUND_TURN = 17;
const ROUND_LIGHT = 0.07;

/**
 * The colour of group `index` of a set: the set's own first, then for every
 * further round its colours turned a little on the colour wheel, lighter
 * and darker by turns, so no group is left without a colour of its own.
 */
const setHue = (palette: SetPalette, index: number): string => {
  const colours = PALETTES[palette];
  const base = colours[index % colours.length] ?? OTHER_HUE;
  const round = Math.floor(index / colours.length);
  if (round === 0) {
    return base;
  }
  const [hue, saturation, light] = hsl(base);
  const side = round % 2 === 1 ? 1 : -1;
  const turned = hue + side * Math.ceil(round / 2) * ROUND_TURN;
  const lighter = Math.min(0.72, Math.max(0.28, light + side * ROUND_LIGHT));
  return fromHsl((turned + 360) % 360, saturation, lighter);
};

/** Steps in lightness of the shades of one colour, by turns lighter and darker. */
const SHADE_STEPS = [0, 0.12, -0.08, 0.2, -0.14, 0.27] as const;
/** The lightness the shades stay within. */
const SHADE_DARKEST = 0.12;
const SHADE_LIGHTEST = 0.85;
/** Each further round of shades loses this much of the colour's saturation. */
const SHADE_GREY = 0.18;

/**
 * Shade `index` of one colour: the colour itself first, then lighter and
 * darker by turns, each round a little greyer, so groups stay apart while
 * the poster keeps to one colour.
 */
const shadeOf = (tone: string, index: number): string => {
  if (index === 0) {
    return tone;
  }
  const [hue, saturation, light] = hsl(tone);
  const step = SHADE_STEPS[index % SHADE_STEPS.length] ?? 0;
  const round = Math.floor(index / SHADE_STEPS.length);
  // A step that would leave the range goes the other way, so a very pale
  // or very dark colour still gives shades that differ.
  const turned = light + step > SHADE_LIGHTEST || light + step < SHADE_DARKEST;
  const lighter = Math.min(
    SHADE_LIGHTEST,
    Math.max(SHADE_DARKEST, turned ? light - step : light + step)
  );
  const greyer = saturation * Math.max(0.25, 1 - round * SHADE_GREY);
  return fromHsl(hue, greyer, lighter);
};

/** How far an ordered ramp of one colour reaches, darker and lighter. */
const RAMP_DARKER = 0.14;
const RAMP_LIGHTER = 0.3;

/**
 * Shade `index` of `count` groups that follow each other (periods of
 * time): from a little darker than the colour to much lighter, the earliest
 * darkest, so the order reads at a glance. The ramp keeps its length and
 * moves within the range where the colour is very pale or very dark.
 */
const rampOf = (tone: string, index: number, count: number): string => {
  const [hue, saturation, light] = hsl(tone);
  const share = count > 1 ? index / (count - 1) : 0;
  const length = RAMP_DARKER + RAMP_LIGHTER;
  const start = Math.min(
    SHADE_LIGHTEST - length,
    Math.max(SHADE_DARKEST, light - RAMP_DARKER)
  );
  return fromHsl(hue, saturation, start + length * share);
};

/** The unknown in one colour: the colour itself, pale and nearly grey. */
const greyShadeOf = (tone: string): string => {
  const [hue, saturation, light] = hsl(tone);
  return fromHsl(hue, saturation * SHADE_GREY, Math.min(0.8, light + 0.22));
};

/**
 * How groups take their colours: one after another from the set, as a ramp
 * through time, or (a fan of ancestors) the four sides of the grandparents
 * so that each parent's two sides are neighbours on the colour wheel.
 */
export type HueOrder = "plain" | "time" | "sides";

const TURN = 2 * Math.PI;

/** Where a colour stands on the wheel, in radians. */
const angleOf = (hex: string): number => oklch(hex)[2];

/** How far round the wheel from one colour to the next. */
const arc = (from: string, to: string): number =>
  (((angleOf(to) - angleOf(from)) % TURN) + TURN) % TURN;

/** The grandparents of a fan: father's father, father's mother, mother's father, mother's mother. */
export const SIDES = 4;

/**
 * The first four colours of a set, ordered so that the father's two sides
 * and the mother's two sides each lie close together on the colour wheel
 * and the two parents far apart. A parent's blend then stays between their
 * own sides (between blue and teal, not a rose next to another side).
 */
const sidesOf = (colours: readonly string[]): string[] => {
  const [a = OTHER_HUE, b = OTHER_HUE, c = OTHER_HUE, d = OTHER_HUE] =
    colours.toSorted((x, y) => angleOf(x) - angleOf(y));
  // A ring of four splits into two pairs of neighbours in two ways: the
  // tighter pairs win.
  const pairs =
    arc(a, b) + arc(c, d) <= arc(b, c) + arc(d, a)
      ? [
          [a, b],
          [c, d],
        ]
      : [
          [b, c],
          [d, a],
        ];
  // The set's first colour stays the father's father's.
  const lead = colours[0] ?? OTHER_HUE;
  const [father = [], mother = []] = pairs[0]?.includes(lead)
    ? pairs
    : pairs.toReversed();
  return [lead, ...father.filter((hue) => hue !== lead), ...mother];
};

/**
 * The colours of a poster's `count` groups and of `OTHER`: its set (or the
 * shades of `tone`, as a ramp where the groups follow in time), with what
 * the user chose instead for a group (by the group's index).
 */
export const huesOf = (
  palette: PosterPalette,
  count: number,
  own: ReadonlyMap<number, string> = new Map(),
  tone = DEFAULT_TONE,
  order: HueOrder = "plain"
): Hues => {
  const mono = palette === "mono";
  const shade = order === "time" ? rampOf : shadeOf;
  const sides =
    order === "sides" && !mono
      ? sidesOf(
          Array.from({ length: SIDES }, (_, group) => setHue(palette, group))
        )
      : [];
  const colourAt = (group: number): string =>
    mono ? shade(tone, group, count) : (sides[group] ?? setHue(palette, group));
  const other = mono ? greyShadeOf(tone) : OTHER_HUE;
  return [
    ...Array.from(
      { length: count },
      (_, group) => own.get(group) ?? colourAt(group)
    ),
    own.get(OTHER) ?? other,
  ];
};

/** A group's colour; `OTHER` (-1) is the last of `hues`. */
export const hueOf = (group: number, hues: Hues): string =>
  hues.at(group) ?? OTHER_HUE;

/** The colour of a couple's field: the middle of both partners' colours. */
export const pairHue = (
  [first, second]: readonly [number, number],
  hues: Hues
): string => blend(hueOf(first, hues), hueOf(second, hues));

/** A group in the legend of a poster: its colour and what it stands for. */
export interface LegendEntry {
  group: number;
  label: string;
  /** Persons in the group, to order and to leave out tiny groups. */
  persons: number;
  /** Width of the label in font heights, once the layout has measured it. */
  width?: number;
  /**
   * The words every entry begins with ("Vorfahren von"), said once ahead
   * of a legend at the foot of a sheet: no colour of its own.
   */
  lead?: boolean;
}

/** Groups the legend on a poster names; the panel names every group. */
const LEGEND_MOST = 16;

/**
 * The groups a poster's legend names: the largest `LEGEND_MOST`, in the
 * order they were given. None for a single group, which needs no telling
 * apart.
 */
export const legendEntries = (
  groups: readonly LegendEntry[]
): readonly LegendEntry[] => {
  if (groups.length < 2) {
    return [];
  }
  if (groups.length <= LEGEND_MOST) {
    return groups;
  }
  const largest = new Set(
    groups.toSorted((a, b) => b.persons - a.persons).slice(0, LEGEND_MOST)
  );
  return groups.filter((entry) => largest.has(entry));
};

/** Width of a legend entry's words, in text heights. */
export const entryWidth = (entry: LegendEntry): number =>
  entry.width ?? entry.label.length * GUESSED_LETTER;

/** The named keys of `counts`, the most frequent first. */
const bySize = <Key>(counts: ReadonlyMap<Key | null, number>): Key[] =>
  [...counts.entries()]
    .filter((entry): entry is [Key, number] => entry[0] !== null)
    .toSorted((a, b) => b[1] - a[1])
    .map(([key]) => key);

/** How many of `keys` there are of each. */
export const countKeys = (
  keys: Iterable<string | null>
): Map<string | null, number> => {
  const counts = new Map<string | null, number>();
  for (const key of keys) {
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
};

/**
 * Every group by its key, one colour each, the largest first. `null` keys
 * (unknown) go to `OTHER`. Where persons were left out by hand, `whole`
 * counts them too: a group then keeps the colour it had with them on.
 */
export const groupsOf = <Key>(
  counts: ReadonlyMap<Key | null, number>,
  /** Order of the chosen groups, where it is not by size (centuries). */
  order?: (a: Key, b: Key) => number,
  whole: ReadonlyMap<Key | null, number> = counts
): Map<Key, number> => {
  const named = [...new Set([...bySize(whole), ...bySize(counts)])];
  const ordered = order ? named.toSorted(order) : named;
  return new Map(
    ordered
      .map((key, index): [Key, number] => [key, index])
      .filter(([key]) => counts.has(key))
  );
};

const luminance = (hex: string): number => {
  const [red, green, blue] = channels(hex).map(linear);
  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0);
};

/** Whichever of `a` and `b` reads better on `fill`. */
export const inkOn = (fill: string, a: string, b: string): string => {
  const back = luminance(fill);
  const contrast = (ink: string) => {
    const front = luminance(ink);
    return (Math.max(back, front) + 0.05) / (Math.min(back, front) + 0.05);
  };
  return contrast(a) >= contrast(b) ? a : b;
};

/**
 * The thinnest line a printer still sets, on the paper, in mm (a quarter
 * point): a drawing shrunk far onto its sheet keeps its hairlines at it.
 */
export const LEAST_LINE = 0.09;

/**
 * A line's width in the drawing's millimetres, never thinner than the
 * paper takes (`thin`, where the drawing knows how far it is shrunk).
 */
export const inked = (width: number, colours: { thin?: number }): number =>
  Math.max(width, colours.thin ?? 0);
