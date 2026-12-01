import { memo } from "react";

import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { DASH_PATTERNS } from "../layout/scene";
import type { RoutedEdge } from "../layout/scene";
import type { ChildEdge } from "../model/types";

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

const EdgePath = ({ edge }: { edge: RoutedEdge }) => {
  if (!edge.relation) {
    return <path d={edge.d} />;
  }
  return (
    <g className="pointer-events-auto">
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
  /** Routes cannot glide with the nodes: they come back once those rest. */
  settle: boolean;
}

/** Every connection in one SVG. */
const EdgesView = ({ edges, width, height, settle }: EdgesProps) => (
  <svg
    aria-hidden="true"
    className={`stroke-input pointer-events-none absolute top-0 left-0 overflow-visible fill-none stroke-[1.5] ${settle ? "tilia-settle" : ""}`}
    height={height}
    width={width}
  >
    {edges.map((edge) => (
      <EdgePath edge={edge} key={edge.id} />
    ))}
  </svg>
);

export const Edges = memo(EdgesView);
