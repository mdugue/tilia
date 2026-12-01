import { memo } from "react";
import type { Ref } from "react";

import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { DASH_PATTERNS } from "../layout/scene";
import type { RoutedEdge } from "../layout/scene";
import type { ChildEdge } from "../model/types";
import { LEAVING } from "./node-shell";

const HOVER_WIDTH = 14;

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
const EdgePath = ({
  edge,
  leaving,
}: {
  edge: RoutedEdge;
  leaving: boolean;
}) => {
  const fade = leaving ? LEAVING : "";
  if (!edge.relation) {
    return (
      <g className={fade} data-motion-id={edge.id}>
        <path d={edge.d} />
      </g>
    );
  }
  return (
    <g className={`pointer-events-auto ${fade}`} data-motion-id={edge.id}>
      <RelationTitle edge={edge.relation} />
      <path d={edge.d} stroke="transparent" strokeWidth={HOVER_WIDTH} />
      <path
        d={edge.d}
        strokeDasharray={DASH_PATTERNS[edge.relation.relation]}
      />
    </g>
  );
};

interface EdgesProps {
  edges: RoutedEdge[];
  width: number;
  height: number;
  /** Ids of edges the next layout no longer has. */
  leaving: ReadonlySet<string>;
  ref: Ref<SVGSVGElement>;
}

/** Every connection in one SVG. */
const EdgesView = ({ edges, width, height, leaving, ref }: EdgesProps) => (
  <svg
    aria-hidden="true"
    className="stroke-input pointer-events-none absolute top-0 left-0 overflow-visible fill-none stroke-[1.5]"
    height={height}
    ref={ref}
    width={width}
  >
    {edges.map((edge) => (
      <EdgePath edge={edge} key={edge.id} leaving={leaving.has(edge.id)} />
    ))}
  </svg>
);

export const Edges = memo(EdgesView);
