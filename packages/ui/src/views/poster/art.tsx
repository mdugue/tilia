import type { Sex } from "@urahn/core";
import { useId, useMemo } from "react";

import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { buildChartLabels } from "../fan/model";
import { buildFanScene } from "../fan/scene/fan-scene";
import type { SceneText } from "../fan/scene/types";
import { BOX_WIDTH, FAN_MM } from "./layout";
import type { PosterBox, PosterLayout } from "./layout";
import { NAME_SIZE, POSTER_MARGIN, TITLE_BAND } from "./paper";
import { SunArt } from "./sun-art";

/*
 * The colours of a poster are those of the paper it is printed on, not of
 * the app: they stay the same in light and dark mode, so they are fixed
 * here instead of coming from the theme tokens.
 */
export const POSTER_THEMES = {
  night: {
    background: "#151a2c",
    box: "#1e2541",
    female: "#e59bb0",
    ink: "#f3ecda",
    line: "#c9a960",
    male: "#9bb8e5",
    muted: "#b8ae97",
    stroke: "#3b4670",
  },
  parchment: {
    background: "#f5eddc",
    box: "#fffaf0",
    female: "#b35d77",
    ink: "#3b2f22",
    line: "#a58e68",
    male: "#56779f",
    muted: "#7a6a55",
    stroke: "#cdb994",
  },
  sage: {
    background: "#edf1e8",
    box: "#fbfdf8",
    female: "#a95c72",
    ink: "#23322a",
    line: "#8aa190",
    male: "#4f7591",
    muted: "#5e6f63",
    stroke: "#c3d0c2",
  },
  white: {
    background: "#ffffff",
    box: "#ffffff",
    female: "#c0587a",
    ink: "#1d1d1f",
    line: "#b4b4ba",
    male: "#3f6fb0",
    muted: "#6e6e73",
    stroke: "#d4d4d9",
  },
} as const;

export type PosterTheme = keyof typeof POSTER_THEMES;

export const POSTER_FONTS = {
  classic:
    '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
  modern: 'Inter, "Helvetica Neue", Helvetica, Arial, sans-serif',
  typewriter:
    '"Courier Prime", "American Typewriter", "Courier New", monospace',
} as const;

export type PosterFont = keyof typeof POSTER_FONTS;

export interface PosterStyle {
  theme: PosterTheme;
  font: PosterFont;
  title: string;
  subtitle: string;
}

const LINE_CHARS = 24;
const PAD = 3;

/** Breaks a name into at most two lines that fit a box. */
const wrap = (text: string): string[] => {
  if (text.length <= LINE_CHARS) {
    return [text];
  }
  const words = text.split(" ");
  let first = "";
  while (
    words.length > 1 &&
    `${first} ${words[0]}`.trim().length <= LINE_CHARS
  ) {
    first = `${first} ${words.shift()}`.trim();
  }
  const rest = words.join(" ");
  return [first || rest, first ? rest : ""].filter(Boolean);
};

type Colours = (typeof POSTER_THEMES)[PosterTheme];

const sexColour = (sex: Sex | undefined, colours: Colours): string => {
  if (sex === "M") {
    return colours.male;
  }
  return sex === "F" ? colours.female : colours.muted;
};

const Box = ({ box, colours }: { box: PosterBox; colours: Colours }) => {
  const labels = useLabels();
  const snapshot = useSnapshot();
  const lines = wrap(labels.person(box.personId));
  const sex = snapshot.persons.get(box.personId)?.sex;
  const nameTop = box.y + PAD + NAME_SIZE;
  const datesY = nameTop + (lines.length - 1) * (NAME_SIZE * 1.2) + 4.6;
  return (
    <g>
      <rect
        fill={colours.box}
        height={box.height}
        rx={2.4}
        stroke={colours.stroke}
        strokeWidth={0.35}
        width={BOX_WIDTH}
        x={box.x}
        y={box.y}
      />
      <circle
        cx={box.x + PAD + 0.9}
        cy={nameTop - 1.2}
        fill={sexColour(sex, colours)}
        r={0.9}
      />
      <text
        fill={colours.ink}
        fontSize={NAME_SIZE}
        fontWeight={600}
        x={box.x + PAD + 3}
        y={nameTop}
      >
        {lines.map((line, index) => (
          <tspan
            dy={index === 0 ? 0 : NAME_SIZE * 1.2}
            key={line}
            x={box.x + PAD + 3}
          >
            {line}
          </tspan>
        ))}
      </text>
      <text fill={colours.muted} fontSize={2.8} x={box.x + PAD + 3} y={datesY}>
        {labels.lifespan(box.personId)}
      </text>
      {box.partners.map((partnerId, index) => (
        <text
          fill={colours.ink}
          fontSize={2.7}
          key={partnerId}
          x={box.x + PAD + 3}
          y={datesY + 6.5 + index * 8}
        >
          <tspan fill={colours.line}>∞ </tspan>
          {labels.person(partnerId, "short")}
          <tspan
            dy={3.3}
            fill={colours.muted}
            fontSize={2.4}
            x={box.x + PAD + 6}
          >
            {labels.lifespan(partnerId)}
          </tspan>
        </text>
      ))}
    </g>
  );
};

const FanText = ({
  text,
  sex,
  colours,
  pathId,
}: {
  text: SceneText;
  sex: Sex | null;
  colours: Colours;
  pathId: string;
}) => {
  const dot =
    text.dot && sex !== null ? (
      <tspan fill={sexColour(sex, colours)} fontSize="0.7em">
        {"● "}
      </tspan>
    ) : null;
  const look = {
    fill: text.muted ? colours.muted : colours.ink,
    fontSize: text.fontSize,
    fontWeight: text.bold ? 600 : 400,
  };
  if (text.kind === "path") {
    return (
      <text {...look} textAnchor="middle">
        <textPath href={`#${pathId}`} startOffset="50%">
          {dot}
          {text.text}
        </textPath>
      </text>
    );
  }
  return (
    <text
      {...look}
      textAnchor={text.anchor}
      transform={
        text.rotate === 0
          ? undefined
          : `rotate(${text.rotate} ${text.x} ${text.y})`
      }
      x={text.x}
      y={text.y}
    >
      {dot}
      {text.text}
    </text>
  );
};

/**
 * The ancestors as a fan: the same cards and words as the fan chart of
 * the tree, in the poster's colours and font. Ids of the text paths are
 * made per drawing, since a poster is drawn several times on one page.
 */
const FanArt = ({
  fan,
  colours,
}: {
  fan: NonNullable<PosterLayout["fan"]>;
  colours: Colours;
}) => {
  const { t } = useTranslation("fan");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const prefix = useId();
  const scene = useMemo(() => {
    const labels = buildChartLabels(snapshot, fan.slots, {
      addParent: () => "",
      description: "",
      locale,
      repeated: (count) => t("chart.repeated", { count }),
      title: "",
      unnamed: t("common:unnamed"),
    });
    return buildFanScene(fan.layout, labels, false);
  }, [snapshot, fan, locale, t]);
  const { minX, minY } = fan.layout.bounds;
  const pathOf = (id: string) => `${prefix}${id}`;
  return (
    <g transform={`scale(${FAN_MM}) translate(${-minX} ${-minY})`}>
      <defs>
        {scene.nodes.flatMap((node) =>
          node.texts.map((text) =>
            text.kind === "path" ? (
              <path d={text.path} id={pathOf(text.id)} key={text.id} />
            ) : null
          )
        )}
      </defs>
      {scene.links.map((link) => (
        <path
          d={link.d}
          fill="none"
          key={link.id}
          stroke={colours.stroke}
          strokeDasharray="2 4"
          strokeWidth={1}
        />
      ))}
      {scene.nodes.map((node) => (
        <g key={node.sosa}>
          <path
            d={node.d}
            fill={colours.box}
            stroke={node.sosa === 1 ? colours.line : colours.stroke}
            strokeWidth={node.sosa === 1 ? 1.6 : 1}
          />
          {node.texts.map((text) => (
            <FanText
              colours={colours}
              key={text.id}
              pathId={pathOf(text.id)}
              sex={node.sex}
              text={text}
            />
          ))}
        </g>
      ))}
    </g>
  );
};

/**
 * The whole poster on a sheet of `width` × `height` mm: background, title
 * band and the tree, scaled by `scale` and centred. Drawn in millimetres,
 * so the same drawing serves the preview, the single sheet and every tile.
 */
export const PosterArt = ({
  layout,
  style,
  width,
  height,
  scale,
}: {
  layout: PosterLayout;
  style: PosterStyle;
  width: number;
  height: number;
  scale: number;
}) => {
  const colours = POSTER_THEMES[style.theme];
  const drawingW = layout.width * scale;
  const drawingH = (layout.height + TITLE_BAND) * scale;
  const left = (width - drawingW) / 2;
  const top = Math.max(POSTER_MARGIN, (height - drawingH) / 2);
  return (
    <g fontFamily={POSTER_FONTS[style.font]}>
      <rect
        fill={colours.background}
        height={height}
        width={width}
        x={0}
        y={0}
      />
      <g transform={`translate(${left} ${top}) scale(${scale})`}>
        <text
          fill={colours.ink}
          fontSize={11}
          letterSpacing={0.2}
          textAnchor="middle"
          x={layout.width / 2}
          y={11}
        >
          {style.title}
        </text>
        {style.subtitle ? (
          <text
            fill={colours.muted}
            fontSize={3.6}
            textAnchor="middle"
            x={layout.width / 2}
            y={19}
          >
            {style.subtitle}
          </text>
        ) : null}
        <g transform={`translate(0 ${TITLE_BAND})`}>
          {layout.fan ? <FanArt colours={colours} fan={layout.fan} /> : null}
          {layout.sun ? <SunArt colours={colours} sun={layout.sun} /> : null}
          {layout.lines.map((points) => (
            <polyline
              fill="none"
              key={points.map((point) => point.join(",")).join(" ")}
              points={points.map((point) => point.join(",")).join(" ")}
              stroke={colours.line}
              strokeLinecap="round"
              strokeWidth={0.45}
            />
          ))}
          {layout.boxes.map((box) => (
            <Box box={box} colours={colours} key={box.key} />
          ))}
        </g>
      </g>
    </g>
  );
};
