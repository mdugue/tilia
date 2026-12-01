import type { ParentRelation } from "@tilia/core";

import { useTranslation } from "../../../i18n";
import { DASH_PATTERNS } from "../layout/scene";
import type { GraphModel } from "../model/types";

const ORDER: readonly ParentRelation[] = [
  "biological",
  "adopted",
  "foster",
  "step",
  "guardian",
  "unknown",
];

const relationsIn = (model: GraphModel): ParentRelation[] => {
  const present = new Set<ParentRelation>(["biological"]);
  for (const edge of model.edges) {
    if (edge.kind === "child") {
      present.add(edge.relation);
    }
  }
  return ORDER.filter((relation) => present.has(relation));
};

const Sample = ({ dash }: { dash: string | undefined }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 28 6"
    className="text-muted-foreground h-1.5 w-7 shrink-0"
  >
    <line
      x1="0"
      y1="3"
      x2="28"
      y2="3"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeDasharray={dash}
    />
  </svg>
);

/**
 * Explains the line styles of the current graph, once there is more than
 * the plain line to explain.
 */
export const Legend = ({ model }: { model: GraphModel }) => {
  const { t } = useTranslation("graph");
  const relations = relationsIn(model);
  if (relations.length < 2) {
    return null;
  }
  return (
    <section
      aria-label={t("legend.title")}
      className="border-border bg-elevated/90 rounded-md border px-2.5 py-1.5 text-xs shadow-sm backdrop-blur-sm"
    >
      <ul className="flex flex-col gap-1">
        {relations.map((relation) => (
          <li key={relation} className="flex items-center gap-2">
            <Sample dash={DASH_PATTERNS[relation]} />
            {t(`domain:parentRelation.${relation}`)}
          </li>
        ))}
      </ul>
    </section>
  );
};
