import { describe, expect, test } from "bun:test";

import { ahnentafel } from "@tilia/core";

import { idByName, loadDemo } from "../../__tests__/demo";
import { computeFanLayout, computePedigreeLayout } from "../../layout";
import { buildChartLabels } from "../../model";
import type { LabelTexts } from "../../model";
import { buildFanScene } from "../../scene/fan-scene";
import { chartFileName } from "../file-name";
import { buildPalette, mixColors, parseColor, toHexColor } from "../palette";
import type { ThemeTokens } from "../palette";
import { escapeXml, renderFanSvg, renderPedigreeSvg } from "../render";

const TOKENS: ThemeTokens = {
  accent: "rgb(138, 90, 0)",
  background: "#fcfcfb",
  foreground: "#1a1d1b",
  line: "#868e89",
  mutedForeground: "rgb(90, 98, 94)",
  sex: { F: "#a83f6d", M: "#2f6fa8", U: "#6c746f", X: "#6b5aa8" },
};

const TEXTS: LabelTexts = {
  addParent: "Elternteil hinzufügen",
  description: "Vorfahren über 4 Generationen",
  locale: "de",
  repeated: (count) => `${count}× in der Ahnentafel`,
  title: "Fächerdiagramm <Lindner> & Co.",
  unnamed: "Ohne Namen",
};

const GENERATIONS = 4;

const loadChart = async () => {
  const { snapshot } = await loadDemo();
  const rootId = idByName(snapshot, "August Wilhelm Lindner");
  const slots = ahnentafel(snapshot, rootId, GENERATIONS);
  return { labels: buildChartLabels(snapshot, slots, TEXTS), slots };
};

const TAG = /<(?<close>\/)?(?<name>[\w:]+)(?<attrs>[^<>]*?)(?<self>\/)?>/gu;

/** Tag balance and attribute quoting; enough to catch a broken writer. */
const assertWellFormed = (xml: string): void => {
  const body = xml.replace(/^<\?xml[^>]*\?>\s*/u, "");
  const stack: string[] = [];
  for (const match of body.matchAll(TAG)) {
    const { close, name = "", attrs = "", self } = match.groups ?? {};
    expect((attrs.match(/"/gu) ?? []).length % 2).toBe(0);
    if (close) {
      expect(stack.pop()).toBe(name);
    } else if (!self) {
      stack.push(name);
    }
  }
  expect(stack).toEqual([]);
  expect(body.replaceAll(TAG, "")).not.toMatch(/[<>]/u);
  expect(body).not.toMatch(/&(?!amp;|lt;|gt;|quot;)/u);
};

describe("renderFanSvg", () => {
  test("is a standalone, well-formed document", async () => {
    const { slots, labels } = await loadChart();
    const layout = computeFanLayout(slots, {
      generations: GENERATIONS,
      openingAngle: 240,
    });
    const svg = renderFanSvg(layout, labels, buildPalette(TOKENS));
    assertWellFormed(svg);
    expect(svg.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toMatch(/<svg[^>]* width="[\d.]+"/u);
    expect(svg).toMatch(/<svg[^>]* height="[\d.]+"/u);
    expect(svg).toMatch(/viewBox="-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+"/u);
    expect(svg).toContain(
      '<title id="tilia-title">Fächerdiagramm &lt;Lindner&gt; &amp; Co.</title>'
    );
    expect(svg).toContain(
      '<desc id="tilia-desc">Vorfahren über 4 Generationen</desc>'
    );
    expect(svg).not.toContain("var(");
    expect(svg).not.toContain("class=");
    expect(svg).not.toContain("style=");
    expect(svg).not.toContain("color-mix");
    expect(svg).not.toContain("NaN");
    expect(svg).toContain('font-family="Inter, Helvetica Neue');
    expect(svg).toContain('<rect fill="#fcfcfb"');
  });

  test("contains the expected names, years and implex marks", async () => {
    const { slots, labels } = await loadChart();
    const layout = computeFanLayout(slots, {
      generations: GENERATIONS,
      openingAngle: 180,
    });
    const svg = renderFanSvg(layout, labels, buildPalette(TOKENS));
    expect(svg).toContain("August Wilhelm");
    expect(svg).toContain("Lindner");
    expect(svg).toContain("Gottlieb");
    expect(svg).toContain("Richter");
    expect(svg).toContain("1758–1825");
    expect(svg.match(/>2×</gu)).toHaveLength(4);
    expect(svg.match(/fill="url\(#tilia-hatch-\d\)"/gu)).toHaveLength(4);
    expect(svg).toContain('stroke="#2f6fa8"');
    expect(svg).toContain('stroke="#a83f6d"');
    expect(svg).toContain("stroke-dasharray");
    expect(svg).toContain("<textPath");
    const hrefs = [...svg.matchAll(/ href="#(?<id>[\w-]+)"/gu)].map(
      (match) => match.groups?.id ?? ""
    );
    expect(hrefs.length).toBeGreaterThan(0);
    for (const id of hrefs) {
      expect(svg).toContain(`id="${id}"`);
    }
  });

  test("text paths run in reading direction on both halves", async () => {
    const { slots, labels } = await loadChart();
    const scene = buildFanScene(
      computeFanLayout(slots, { generations: 2, openingAngle: 360 }),
      labels
    );
    const sweepOf = (sosa: number): string | undefined => {
      const text = scene.nodes
        .find((node) => node.sosa === sosa)
        ?.texts.find((item) => item.kind === "path");
      return text?.kind === "path" ? text.path.split(" ")[3] : undefined;
    };
    // Sosa 5 sits on the upper half (clockwise), 4 on the lower (reversed).
    expect(sweepOf(5)).toBe("1");
    expect(sweepOf(4)).toBe("0");
  });
});

describe("renderPedigreeSvg", () => {
  test("draws boxes, connectors and Kekulé numbers", async () => {
    const { slots, labels } = await loadChart();
    const layout = computePedigreeLayout(slots, { generations: GENERATIONS });
    const svg = renderPedigreeSvg(layout, labels, buildPalette(TOKENS));
    assertWellFormed(svg);
    expect(svg).not.toContain("var(");
    expect(svg).toContain("August Wilhelm Lindner");
    expect(svg).toContain("Johann Christoph");
    expect(svg).toContain(">14<");
    expect(
      svg.match(/<path d="M[\d.,-]+H[\d.-]+V[\d.-]+H[\d.-]+"/gu)
    ).toHaveLength(layout.links.length);
  });
});

describe("palette helpers", () => {
  test("parse, mix and normalise colours", () => {
    expect(parseColor("#fff")).toEqual([255, 255, 255]);
    expect(parseColor("rgb(47, 111, 168)")).toEqual([47, 111, 168]);
    expect(parseColor("rgba(1 2 3 / 0.5)")).toEqual([1, 2, 3]);
    expect(parseColor("color(srgb 1 0 0)")).toBeNull();
    expect(toHexColor("rgb(47, 111, 168)")).toBe("#2f6fa8");
    expect(toHexColor("oklch(0.5 0 0)")).toBe("oklch(0.5 0 0)");
    expect(mixColors("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mixColors("#2f6fa8", "#ffffff", 0)).toBe("#ffffff");
    const palette = buildPalette(TOKENS);
    expect(palette.sex.M.stroke).toBe("#2f6fa8");
    expect(palette.sex.M.fill).toMatch(/^#[\da-f]{6}$/u);
    expect(palette.sex.M.fill).not.toBe(palette.sex.F.fill);
    expect(palette.accent).toBe("#8a5a00");
  });

  test("escapes XML metacharacters", () => {
    expect(escapeXml(`a<b & "c">`)).toBe("a&lt;b &amp; &quot;c&quot;&gt;");
  });
});

describe("chartFileName", () => {
  test("ASCII slug with the chart kind in front", () => {
    expect(chartFileName("fan", "Johann Gottfried Lindner")).toBe(
      "fan-johann-gottfried-lindner.svg"
    );
    expect(chartFileName("pedigree", "Zoë Müller-Groß")).toBe(
      "pedigree-zoe-muller-gross.svg"
    );
    expect(chartFileName("fan", " ?? ")).toBe("fan.svg");
  });
});
