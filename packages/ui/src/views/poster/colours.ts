/**
 * The colours of groups on a poster (places, lines, branches). Like the
 * themes they belong to the paper, not to the app; each is mixed towards
 * the colour of a field, so they suit every theme.
 */
export const GROUP_HUES = [
  "#3b6ea8",
  "#c0703a",
  "#2f8f8a",
  "#b84a5a",
  "#5a9a5a",
  "#7a62b0",
  "#8a7a2a",
  "#4a8fb8",
] as const;
export const OTHER_HUE = "#8c8577";

/** Index of the colour for everything not in a group of its own. */
export const OTHER = GROUP_HUES.length;

export const hueOf = (group: number): string => GROUP_HUES[group] ?? OTHER_HUE;

const channels = (hex: string): [number, number, number] => [
  Number.parseInt(hex.slice(1, 3), 16),
  Number.parseInt(hex.slice(3, 5), 16),
  Number.parseInt(hex.slice(5, 7), 16),
];

/** `hex` mixed with `towards`; `share` 0 is `hex`, 1 is `towards`. */
export const mix = (hex: string, towards: string, share: number): string => {
  const from = channels(hex);
  const to = channels(towards);
  const parts = from.map((value, index) =>
    Math.round(value + ((to[index] ?? value) - value) * share)
      .toString(16)
      .padStart(2, "0")
  );
  return `#${parts.join("")}`;
};

/** A group in the legend of a poster: its colour and what it stands for. */
export interface LegendEntry {
  group: number;
  label: string;
  /** Persons in the group, to order and to leave out tiny groups. */
  persons: number;
}

/**
 * The largest groups by their key, one colour each; the rest share
 * `OTHER`. `null` keys (unknown) always go to `OTHER`.
 */
export const groupsOf = <Key>(
  counts: ReadonlyMap<Key | null, number>,
  /** Order of the chosen groups, where it is not by size (centuries). */
  order?: (a: Key, b: Key) => number
): Map<Key, number> => {
  const named = [...counts.entries()]
    .filter((entry): entry is [Key, number] => entry[0] !== null)
    .toSorted((a, b) => b[1] - a[1])
    .slice(0, GROUP_HUES.length)
    .map(([key]) => key);
  const ordered = order ? named.toSorted(order) : named;
  return new Map(ordered.map((key, index) => [key, index]));
};

const luminance = (hex: string): number => {
  const [red, green, blue] = channels(hex).map((value) => {
    const share = value / 255;
    return share <= 0.04 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  });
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
