import { memo, useMemo } from "react";
import type { Ref } from "react";

import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { LEAVING } from "../../tree/glide";
import { DASH_PATTERNS } from "../layout/scene";
import type { RoutedEdge } from "../layout/scene";
import { NO_EDGES, trailBetween } from "../model/trail";
import type { ChildEdge, GraphModel } from "../model/types";
import { usePointed } from "./state";

const HOVER_WIDTH = 14;
/** On the way from the pointed person to the one the tree is built around. */
const MARKED = "stroke-accent stroke-2";
/** The line of an empty place, dashed like the place itself. */
const PENDING_DASH = "4 3";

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

/**
 * One connection. `useMotion` finds the group by its id and moves every
 * path in it along with the nodes.
 */
const EdgePathView = ({
  edge,
  leaving,
  marked,
}: {
  edge: RoutedEdge;
  leaving: boolean;
  marked: boolean;
}) => {
  const tone = `${leaving ? LEAVING : ""} ${marked ? MARKED : ""}`;
  if (!edge.relation) {
    return (
      <g className={tone} data-motion-id={edge.id}>
        <path
          d={edge.d}
          strokeDasharray={edge.pending ? PENDING_DASH : undefined}
        />
      </g>
    );
  }
  return (
    <g className={`pointer-events-auto ${tone}`} data-motion-id={edge.id}>
      <RelationTitle edge={edge.relation} />
      <path d={edge.d} stroke="transparent" strokeWidth={HOVER_WIDTH} />
      <path
        d={edge.d}
        strokeDasharray={DASH_PATTERNS[edge.relation.relation]}
      />
    </g>
  );
};

/** Memoised: pointing at a person changes only the edges on the way. */
const EdgePath = memo(EdgePathView);

interface EdgesProps {
  model: GraphModel;
  /** The node of the person the tree is built around. */
  focusId: string | undefined;
  edges: RoutedEdge[];
  width: number;
  height: number;
  /** Ids of edges the next layout no longer has. */
  leaving: ReadonlySet<string>;
  ref: Ref<SVGSVGElement>;
}

/**
 * Every connection in one SVG. Resting on a person marks how they hang
 * together with the focus person; the marked lines are drawn last, so the
 * lines they share a stretch with do not cover them. Only this layer
 * follows the pointed node, not the whole canvas.
 */
const EdgesView = ({
  model,
  focusId,
  edges,
  width,
  height,
  leaving,
  ref,
}: EdgesProps) => {
  // A node that left the tree under the pointer never said so: only a
  // node that is still shown counts as pointed at.
  const shown = useMemo(
    () => new Set(model.persons.map((person) => person.id)),
    [model]
  );
  const pointedId = usePointed(shown);
  const trail = useMemo(
    () =>
      pointedId && focusId ? trailBetween(model, pointedId, focusId) : NO_EDGES,
    [model, pointedId, focusId]
  );
  const ordered = useMemo(
    () => [
      ...edges.filter((edge) => !trail.has(edge.id)),
      ...edges.filter((edge) => trail.has(edge.id)),
    ],
    [edges, trail]
  );
  return (
    <svg
      aria-hidden="true"
      className="stroke-input pointer-events-none absolute top-0 left-0 overflow-visible fill-none stroke-[1.5]"
      height={height}
      ref={ref}
      width={width}
    >
      {ordered.map((edge) => (
        <EdgePath
          edge={edge}
          key={edge.id}
          leaving={leaving.has(edge.id)}
          marked={trail.has(edge.id)}
        />
      ))}
    </svg>
  );
};

export const Edges = memo(EdgesView);
