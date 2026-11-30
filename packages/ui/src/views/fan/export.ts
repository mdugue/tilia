import type { TiliaPlatform } from "@tilia/core";

import type { ChartScene } from "./scene/types";
import { buildPalette, TOKEN_VARIABLES } from "./svg/palette";
import type { ThemeTokens } from "./svg/palette";
import { renderSceneSvg } from "./svg/render";

const PRINT_BACKGROUND = "#ffffff";

/**
 * Resolves the theme tokens to concrete colours through a probe element.
 * `light` forces the light variant of every `light-dark()` token.
 */
const readThemeTokens = (host: Element, light: boolean): ThemeTokens => {
  const probe = document.createElement("span");
  probe.style.display = "none";
  if (light) {
    probe.style.colorScheme = "light";
  }
  host.append(probe);
  const read = (variable: string): string => {
    probe.style.color = `var(${variable})`;
    return getComputedStyle(probe).color;
  };
  const tokens: ThemeTokens = {
    accent: read(TOKEN_VARIABLES.accent),
    background: light ? PRINT_BACKGROUND : read(TOKEN_VARIABLES.background),
    foreground: read(TOKEN_VARIABLES.foreground),
    line: read(TOKEN_VARIABLES.line),
    mutedForeground: read(TOKEN_VARIABLES.mutedForeground),
    sex: {
      F: read(TOKEN_VARIABLES.sexF),
      M: read(TOKEN_VARIABLES.sexM),
      U: read(TOKEN_VARIABLES.sexU),
      X: read(TOKEN_VARIABLES.sexX),
    },
  };
  probe.remove();
  return tokens;
};

interface ExportRequest {
  platform: TiliaPlatform;
  scene: ChartScene;
  fileName: string;
  /** White background and light colours, for printing. */
  printLight: boolean;
}

/** Saves the scene as a standalone SVG; false when the user cancelled. */
export const exportChartSvg = async ({
  platform,
  scene,
  fileName,
  printLight,
}: ExportRequest): Promise<boolean> => {
  const tokens = readThemeTokens(document.body, printLight);
  const svg = renderSceneSvg(scene, buildPalette(tokens));
  return await platform.files.saveFile({
    bytes: new TextEncoder().encode(svg),
    mimeType: "image/svg+xml",
    name: fileName,
  });
};
