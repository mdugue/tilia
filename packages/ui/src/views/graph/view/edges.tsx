import { memo } from "react";
import type { RefObject } from "react";

import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import type { ChildEdge } from "../model/types";
import { DASH_PATTERNS } from "./scene";
import type { RoutedEdge } from "./scene";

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

const EdgePathView = ({ edge }: { edge: RoutedEdge }) => {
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

const EdgePath = memo(EdgePathView);

interface EdgesProps {
  edges: RoutedEdge[];
  width: number;
  height: number;
  ref: RefObject<SVGSVGElement | null>;
}

/**
 * Every connection in one SVG. Routes cannot glide with the nodes, so the
 * layer hides while `data-settling` is set and fades back in afterwards.
 */
export const Edges = ({ edges, width, height, ref }: EdgesProps) => (
  <svg
    aria-hidden="true"
    className="stroke-input pointer-events-none absolute top-0 left-0 overflow-visible fill-none stroke-[1.5] transition-opacity data-settling:opacity-0 data-settling:transition-none"
    height={height}
    ref={ref}
    width={width}
  >
    {edges.map((edge) => (
      <EdgePath edge={edge} key={edge.id} />
    ))}
  </svg>
);
