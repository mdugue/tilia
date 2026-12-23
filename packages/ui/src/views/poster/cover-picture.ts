import type { PosterLayout } from "./layout";
import { CORE } from "./rings";
import { barHeight, rowY } from "./timeline";

/*
 * What a folded plan shows inside, small and quiet for its cover: the shapes
 * of its own drawing without their names, so that two plans in one gift are
 * told apart before they are opened.
 */

export interface CoverPicture {
  /** The boxes, lives or fields, as one path in the drawing's millimetres. */
  shapes: string;
  /** What joins them; empty where nothing does. */
  lines: string;
  width: number;
  height: number;
}

/** To a tenth of a millimetre: the picture is drawn at a fraction of its size. */
const at = (value: number): string => value.toFixed(1);

const rect = (x: number, y: number, width: number, height: number): string =>
  `M${at(x)} ${at(y)}h${at(width)}v${at(height)}h${at(-width)}Z`;

const disc = (x: number, y: number, radius: number): string => {
  const r = at(radius);
  const across = at(2 * radius);
  return `M${at(x - radius)} ${at(y)}a${r} ${r} 0 1 0 ${across} 0a${r} ${r} 0 1 0 ${at(-2 * radius)} 0Z`;
};

export const coverPictureOf = ({
  boxes,
  fan,
  foot = 0,
  height,
  lines,
  sun,
  timeline,
  width,
}: PosterLayout): CoverPicture => {
  const shapes = [
    ...boxes.map((box) => rect(box.x, box.y, box.width, box.height)),
    ...(timeline?.bars ?? []).map((bar) => {
      const high = barHeight(timeline?.pitch ?? 0);
      const y = rowY(bar.row, timeline?.pitch ?? 0) - high / 2;
      return rect(bar.x0, y, bar.x1 - bar.x0, high);
    }),
    ...(fan ? [disc(fan.centre.x, fan.centre.y, fan.centre.radius)] : []),
    ...(fan?.segments ?? []).map(({ path }) => path),
    ...(sun?.fans ?? []).flatMap((each) => [
      disc(each.x, each.y, CORE),
      ...each.segments.map(({ path }) => path),
    ]),
  ];
  return {
    height: height - foot,
    lines: lines
      .map(
        ({ points }) =>
          `M${points.map(([x, y]) => `${at(x)} ${at(y)}`).join("L")}`
      )
      .join(""),
    shapes: shapes.join(""),
    width,
  };
};
