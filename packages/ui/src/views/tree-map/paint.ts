import { traceArc, traceLife, widthFor } from "../../components/map/arcs";
import { arcBetween, arcUntil, pointOnArc } from "../../components/map/camera";
import { eased } from "../../components/map/journey-play";
import type { DrawMap } from "../../components/map/view";
import type { Playhead } from "../../lib/playhead";
import { whereAt } from "./lives";
import type { Life, Tie, Trail } from "./lives";

/** A move is seen this long after it, in seconds of playing. */
const FADE_WAYS = 9;
const DOT = 3.5;
/** The more lines there are, the quieter each is drawn. */
const MANY_TIES = 30;
const LOUD = 0.55;
const QUIET = 0.09;
/** A line across the whole screen is quieter still: it says less. */
const FAR = 420;

/**
 * All times at once: from the places of the parents to those of their
 * children, and the way of the tree's person over them.
 */
export const overviewPaint =
  ({
    ties,
    root,
    share,
  }: {
    ties: readonly Tie[];
    root: Life | null;
    /** How much of the lines has grown, 0 to 1. */
    share: () => number;
  }): DrawMap =>
  (context, at, inks) => {
    const grown = eased(share());
    if (grown === 0) {
      return;
    }
    context.lineCap = "round";
    context.strokeStyle = inks.quiet;
    const loud = Math.max(QUIET, LOUD * Math.min(1, MANY_TIES / ties.length));
    for (const { count, from, to } of ties) {
      const start = at(from);
      const end = at(to);
      const length = Math.hypot(end.x - start.x, end.y - start.y);
      context.globalAlpha = loud * Math.min(1, FAR / Math.max(length, 1));
      context.lineWidth = widthFor(count);
      traceArc(context, arcUntil(arcBetween(start, end), grown));
    }
    context.globalAlpha = 1;
    let from = root?.origin;
    for (const to of root?.stations ?? []) {
      if (from && from.placeId !== to.placeId) {
        const arc = arcUntil(arcBetween(at(from), at(to)), grown);
        traceLife(context, arc, inks);
      }
      from = to;
    }
  };

/** One moment: who is on the way, and the moves of the years before. */
export const yearPaint =
  ({
    lives,
    trails,
    playhead,
    wayYears,
  }: {
    lives: readonly Life[];
    trails: readonly Trail[];
    playhead: Playhead;
    wayYears: number;
  }): DrawMap =>
  (context, at, inks) => {
    const now = playhead.now();
    const lasts = wayYears * FADE_WAYS;
    context.lineCap = "round";
    context.strokeStyle = inks.line;
    context.lineWidth = 2;
    for (const { from, to, year } of trails) {
      if (year > now) {
        break;
      }
      const age = (now - year) / lasts;
      if (age < 1) {
        context.globalAlpha = 0.7 * (1 - age);
        traceArc(context, arcBetween(at(from), at(to)));
      }
    }
    for (const life of lives) {
      const where = whereAt(life, now, wayYears);
      if (where && "from" in where) {
        const arc = arcBetween(at(where.from), at(where.to));
        const along = eased(where.along);
        context.globalAlpha = 0.9;
        traceArc(context, arcUntil(arc, along));
        const { x, y } = pointOnArc(arc, along);
        context.fillStyle = inks.line;
        context.beginPath();
        context.arc(x, y, DOT, 0, Math.PI * 2);
        context.fill();
      }
    }
  };
