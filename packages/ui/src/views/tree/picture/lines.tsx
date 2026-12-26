import { memo, useMemo } from "react";
import type { CSSProperties } from "react";

import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { routePath } from "../../graph/layout/path";
import { DASH_PATTERNS } from "../../graph/layout/scene";
import type { ChildEdge } from "../../graph/model/types";
import { LEAVING } from "../glide";
import { usePointed } from "./pointed";
import type { TreeLine, TreePicture } from "./types";

const HOVER_WIDTH = 14;
/** On the way from the pointed person to the one the tree is built around. */
const MARKED = "urahn-line-marked";
/** From one partner to the other: left out where it lies under a box. */
const BESIDE = "urahn-line-beside";
/** The line of an empty place, dashed like the place itself. */
const PENDING_DASH = "4 3";
const NO_LINES: ReadonlySet<string> = new Set();

const RelationTitle = ({ edge }: { edge: ChildEdge }) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const relation = t(`domain:parentRelation.${edge.relation}`);
  return (
    <title>
      {edge.appliesToPersonId
        ? t("edge.relationFor", {
            name: labels.person(edge.appliesToPersonId),
            relation,
          })
        : t("edge.relation", { relation })}
    </title>
  );
};

const scaleStyle = (scale: number | undefined): CSSProperties | undefined =>
  scale === undefined
    ? undefined
    : // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React's style type knows no custom properties
      ({ "--scale": scale } as CSSProperties);

/** One line; `usePictureMotion` finds the group by its id and moves its paths. */
const LineView = ({
  line,
  leaving,
  marked,
}: {
  line: TreeLine;
  leaving: boolean;
  marked: boolean;
}) => {
  const d = routePath(line.points);
  const tone = `${leaving ? LEAVING : ""} ${marked ? MARKED : ""} ${line.beside ? BESIDE : ""}`;
  const { relation } = line;
  if (!relation) {
    return (
      <g className={tone} data-line={line.id} style={scaleStyle(line.scale)}>
        <path d={d} strokeDasharray={line.pending ? PENDING_DASH : undefined} />
      </g>
    );
  }
  return (
    <g className={`pointer-events-auto ${tone}`} data-line={line.id}>
      <RelationTitle edge={relation} />
      <path d={d} stroke="transparent" strokeWidth={HOVER_WIDTH} />
      <path d={d} strokeDasharray={DASH_PATTERNS[relation.relation]} />
    </g>
  );
};

/** Memoised: pointing at a person changes only the lines on the way. */
const Line = memo(LineView);

/**
 * Every line of a tree in one drawing. Resting on a person marks how they
 * hang together with the one the tree is built around; the marked lines are
 * drawn last, so those they share a stretch with do not cover them.
 */
const LinesView = ({
  picture: { lines, parts, trail },
  leaving,
}: {
  picture: TreePicture;
  /** Ids of lines the next picture no longer has. */
  leaving: ReadonlySet<string>;
}) => {
  const shown = useMemo(() => new Set(parts.map(({ key }) => key)), [parts]);
  const pointed = usePointed(shown);
  const marked = useMemo(
    () => (pointed === null ? NO_LINES : trail(pointed)),
    [pointed, trail]
  );
  const ordered = useMemo(
    () => [
      ...lines.filter(({ id }) => !marked.has(id)),
      ...lines.filter(({ id }) => marked.has(id)),
    ],
    [lines, marked]
  );
  return (
    <svg
      aria-hidden="true"
      className="urahn-lines pointer-events-none absolute top-0 left-0 size-px overflow-visible"
    >
      {ordered.map((line) => (
        <Line
          key={line.id}
          leaving={leaving.has(line.id)}
          line={line}
          marked={marked.has(line.id)}
        />
      ))}
    </svg>
  );
};

export const Lines = memo(LinesView);
