import type { FanLayout, PedigreeLayout } from "../layout";
import { buildFanScene } from "../scene/fan-scene";
import { num } from "../scene/format";
import { buildPedigreeScene } from "../scene/pedigree-scene";
import { HATCH_VARIANTS } from "../scene/types";
import type {
  ChartLabels,
  ChartScene,
  SceneNode,
  SceneText,
} from "../scene/types";
import type { ChartPalette } from "./palette";

type Attributes = Record<string, string | number | null | undefined>;

const ENTITIES: Record<string, string> = {
  '"': "&quot;",
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
};

export const escapeXml = (value: string): string =>
  value.replaceAll(/[&<>"]/gu, (char) => ENTITIES[char] ?? char);

const attributes = (values: Attributes): string =>
  Object.entries(values)
    .filter(([, value]) => value !== null && value !== undefined)
    .map(([name, value]) => ` ${name}="${escapeXml(String(value))}"`)
    .join("");

const element = (name: string, values: Attributes, content?: string): string =>
  content === undefined
    ? `<${name}${attributes(values)}/>`
    : `<${name}${attributes(values)}>${content}</${name}>`;

export const HATCH_SIZE = 6;
const HATCH_STEP = 45;
export const HATCH_WIDTH = 1.4;
export const HATCH_OPACITY = 0.45;
export const BADGE_RADIUS = 7.5;
export const BADGE_FONT = 7.5;
export const BADGE_TEXT_SHIFT = 2.6;
const DASH = "4 3";
export const GUIDE_OPACITY = 0.35;
const SEMIBOLD = 600;

export const hatchRotation = (variant: number): number =>
  HATCH_STEP * (variant % HATCH_VARIANTS) + HATCH_STEP;

const hatchPatterns = (palette: ChartPalette): string =>
  Array.from({ length: HATCH_VARIANTS }, (_unused, variant) =>
    element(
      "pattern",
      {
        height: HATCH_SIZE,
        id: `tilia-hatch-${variant}`,
        patternTransform: `rotate(${hatchRotation(variant)})`,
        patternUnits: "userSpaceOnUse",
        width: HATCH_SIZE,
      },
      element("line", {
        stroke: palette.accent,
        "stroke-opacity": HATCH_OPACITY,
        "stroke-width": HATCH_WIDTH,
        x1: 0,
        x2: 0,
        y1: 0,
        y2: HATCH_SIZE,
      })
    )
  ).join("");

const textPaths = (nodes: SceneNode[]): string =>
  nodes
    .flatMap((node) => node.texts)
    .map((text) =>
      text.kind === "path"
        ? element("path", { d: text.path, id: `tilia-${text.id}` })
        : ""
    )
    .join("");

const textElement = (text: SceneText, palette: ChartPalette): string => {
  const shared: Attributes = {
    fill: text.muted ? palette.mutedForeground : palette.foreground,
    "font-size": num(text.fontSize),
    "font-weight": text.bold ? SEMIBOLD : null,
  };
  if (text.kind === "path") {
    const href = `#tilia-${text.id}`;
    return element(
      "text",
      { ...shared, "text-anchor": "middle" },
      element(
        "textPath",
        { href, startOffset: "50%", "xlink:href": href },
        escapeXml(text.text)
      )
    );
  }
  return element(
    "text",
    {
      ...shared,
      "text-anchor": text.anchor,
      transform:
        text.rotate === 0
          ? null
          : `rotate(${num(text.rotate)} ${num(text.x)} ${num(text.y)})`,
      x: num(text.x),
      y: num(text.y),
    },
    escapeXml(text.text)
  );
};

const badgeElement = (node: SceneNode, palette: ChartPalette): string => {
  if (!node.badge) {
    return "";
  }
  const { x, y, text } = node.badge;
  return (
    element("circle", {
      cx: num(x),
      cy: num(y),
      fill: palette.accent,
      r: BADGE_RADIUS,
    }) +
    element(
      "text",
      {
        fill: palette.onAccent,
        "font-size": BADGE_FONT,
        "font-weight": SEMIBOLD,
        "text-anchor": "middle",
        x: num(x),
        y: num(y + BADGE_TEXT_SHIFT),
      },
      escapeXml(text)
    )
  );
};

const shapeElement = (node: SceneNode, palette: ChartPalette): string => {
  if (node.sex === null) {
    return element("path", {
      d: node.d,
      fill: "none",
      stroke: palette.line,
      "stroke-dasharray": DASH,
      "stroke-width": 1,
    });
  }
  const paint = palette.sex[node.sex];
  const hatch =
    node.implexGroup === null
      ? ""
      : element("path", {
          d: node.d,
          fill: `url(#tilia-hatch-${node.implexGroup % HATCH_VARIANTS})`,
          stroke: palette.accent,
          "stroke-width": 1.5,
        });
  return (
    element("path", {
      d: node.d,
      fill: paint.fill,
      stroke: paint.stroke,
      "stroke-width": 1,
    }) + hatch
  );
};

const nodeElement = (node: SceneNode, palette: ChartPalette): string =>
  element(
    "g",
    {},
    shapeElement(node, palette) +
      node.texts.map((text) => textElement(text, palette)).join("") +
      badgeElement(node, palette)
  );

/** Empty slots first, so the outlines of persons stay on top. */
export const paintOrder = (nodes: SceneNode[]): SceneNode[] =>
  nodes.toSorted(
    (a, b) => Number(a.sex !== null) - Number(b.sex !== null) || a.sosa - b.sosa
  );

/**
 * Standalone SVG document: explicit size and viewBox, presentation
 * attributes only (no CSS, no classes), `<title>` and `<desc>` for
 * assistive technology. Pass a palette of concrete colours.
 */
export const renderSceneSvg = (
  scene: ChartScene,
  palette: ChartPalette
): string => {
  const { minX, minY, width, height } = scene.bounds;
  const nodes = paintOrder(scene.nodes);
  const background =
    palette.background === null
      ? ""
      : element("rect", {
          fill: palette.background,
          height: num(height),
          width: num(width),
          x: num(minX),
          y: num(minY),
        });
  const links = element(
    "g",
    {
      fill: "none",
      stroke: palette.line,
      "stroke-opacity": scene.kind === "fan" ? GUIDE_OPACITY : null,
      "stroke-width": 1,
    },
    scene.links.map((link) => element("path", { d: link.d })).join("")
  );
  const body = [
    element("title", { id: "tilia-title" }, escapeXml(scene.title)),
    element("desc", { id: "tilia-desc" }, escapeXml(scene.description)),
    element("defs", {}, hatchPatterns(palette) + textPaths(nodes)),
    background,
    links,
    ...nodes.map((node) => nodeElement(node, palette)),
  ].join("\n");
  const svg = element(
    "svg",
    {
      "aria-labelledby": "tilia-title tilia-desc",
      "font-family": palette.fontFamily,
      height: num(height),
      role: "img",
      viewBox: [minX, minY, width, height].map(num).join(" "),
      width: num(width),
      xmlns: "http://www.w3.org/2000/svg",
      "xmlns:xlink": "http://www.w3.org/1999/xlink",
    },
    `\n${body}\n`
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n${svg}\n`;
};

/** The fan chart as a standalone SVG string; needs no DOM. */
export const renderFanSvg = (
  layout: FanLayout,
  labels: ChartLabels,
  palette: ChartPalette
): string => renderSceneSvg(buildFanScene(layout, labels), palette);

export const renderPedigreeSvg = (
  layout: PedigreeLayout,
  labels: ChartLabels,
  palette: ChartPalette
): string => renderSceneSvg(buildPedigreeScene(layout, labels), palette);
