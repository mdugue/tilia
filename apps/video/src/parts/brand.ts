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
