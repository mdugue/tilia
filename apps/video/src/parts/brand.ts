// The look of urahn.app (apps/site/src/styles.css), so the videos and the
// site read as one.
import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const COLOR = {
  line: "#e4e2dc",
  muted: "#66645f",
  page: "#f6f5f2",
  raised: "#ffffff",
  text: "#1d1c1a",
} as const;

/**
 * The colour of a topic, the same as on its YouTube thumbnail: a dark
 * ground in three steps, from its deepest edge to the light in the middle.
 * The scenes around the recording stand on it; the app keeps its own look.
 */
export interface Tone {
  deep: string;
  mid: string;
  high: string;
}

export const TONES = {
  backup: { deep: "#18110b", high: "#5a4128", mid: "#33251a" },
  berry: { deep: "#2e0f10", high: "#8a3b3c", mid: "#5e2224" },
  blue: { deep: "#121829", high: "#2b3658", mid: "#1c2540" },
  forest: { deep: "#0d1c15", high: "#2f5446", mid: "#1b3529" },
  petrol: { deep: "#0c1f23", high: "#2e5a62", mid: "#1a3b42" },
} as const satisfies Record<string, Tone>;

/** Text on a toned ground. */
export const ON_TONE = {
  muted: "rgba(243, 241, 236, 0.72)",
  text: "#f3f1ec",
} as const;

/** The ground of a toned scene: lit a little right of the middle, dark at the edges. */
export const toneGround = (tone: Tone): string =>
  `radial-gradient(ellipse 85% 95% at 62% 45%, ${tone.high} 0%, ${tone.mid} 58%, ${tone.deep} 100%)`;

/** `#rrggbb` with an alpha, for gradients that fade into a tone. */
export const withAlpha = (hex: string, alpha: number): string => {
  const [r, g, b] = [1, 3, 5].map((at) =>
    Number.parseInt(hex.slice(at, at + 2), 16)
  );
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const SANS = "Inter, sans-serif";
export const DISPLAY = "'Bricolage Grotesque', Inter, sans-serif";

/** Both fonts are variable; one file each carries every weight. */
export const loadBrandFonts = async (): Promise<void> => {
  await Promise.all([
    loadFont({
      family: "Inter",
      url: staticFile("fonts/inter-latin-opsz-normal.woff2"),
      weight: "100 900",
    }),
    loadFont({
      family: "Bricolage Grotesque",
      url: staticFile("fonts/bricolage-grotesque-latin-opsz-normal.woff2"),
      weight: "200 800",
    }),
  ]);
};
