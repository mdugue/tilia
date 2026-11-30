import { BaseEdge } from "@xyflow/react";
import type { EdgeProps } from "@xyflow/react";
import { memo } from "react";

import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import type { RouteFlowEdge } from "../layout/flow";
import { routePath } from "../layout/path";
import type { ChildEdge } from "../model/types";

const HOVER_WIDTH = 14;

/** Tooltip text of a non-biological child link. */
export const useRelationText = (): ((edge: ChildEdge) => string) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  return (edge) => {
    const relation = t(`domain:parentRelation.${edge.relation}`);
    return edge.appliesToPersonId
      ? t("edge.relationFor", {
          name: labels.person(edge.appliesToPersonId),
          relation,
        })
      : t("edge.relation", { relation });
  };
};

const RelationTitle = ({ edge }: { edge: ChildEdge }) => {
  const describe = useRelationText();
  return <title>{describe(edge)}</title>;
};

const RouteEdgeView = ({
  data,
  style,
  sourceX,
  sourceY,
  targetX,
  targetY,
}: EdgeProps<RouteFlowEdge>) => {
  const points = data?.points ?? [];
  // Without a route (should not happen) fall back to a straight line.
  const path = routePath(
    points.length > 1
      ? points
      : [
          { x: sourceX, y: sourceY },
          { x: targetX, y: targetY },
        ]
  );
  const child = data?.child;
  if (!child || child.biological) {
    return <BaseEdge path={path} style={style} interactionWidth={0} />;
  }
  return (
    <g>
      <RelationTitle edge={child} />
      <BaseEdge path={path} style={style} interactionWidth={HOVER_WIDTH} />
    </g>
  );
};

export const RouteEdge = memo(RouteEdgeView);
