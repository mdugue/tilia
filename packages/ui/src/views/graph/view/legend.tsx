import { PARENT_RELATIONS } from "@urahn/core";
import type { ParentRelation } from "@urahn/core";

import { useTranslation } from "../../../i18n";
import { DASH_PATTERNS } from "../layout/scene";
import type { GraphModel } from "../model/types";
import { THREAD_DASH } from "./circle";

const relationsIn = (model: GraphModel): ParentRelation[] => {
  const present = new Set<ParentRelation>(["biological"]);
  for (const edge of model.edges) {
    if (edge.kind === "child") {
      present.add(edge.relation);
    }
  }
  return PARENT_RELATIONS.filter((relation) => present.has(relation));
};

const Sample = ({
  dash,
  tone = "text-muted-foreground",
  dotted = false,
}: {
  dash: string | undefined;
  tone?: string;
  /** Dots, as the circle's threads are drawn. */
  dotted?: boolean;
}) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 28 6"
    className={`h-1.5 w-7 shrink-0 ${tone}`}
  >
    <line
      x1="2"
      y1="3"
      x2="26"
      y2="3"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeDasharray={dash}
      strokeLinecap={dotted ? "round" : undefined}
    />
  </svg>
);

/**
 * Explains the line styles of the current graph, once there is more than
 * the plain line to explain: other kinds of parents, or the threads of
 * the circle.
 */
export const Legend = ({
  model,
  threads,
}: {
  model: GraphModel;
  /** Whether threads of the circle are drawn. */
  threads: boolean;
}) => {
  const { t } = useTranslation("graph");
  const relations = relationsIn(model);
  if (relations.length < 2 && !threads) {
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
        {threads ? (
          <li className="flex items-center gap-2">
            <Sample dash={THREAD_DASH} dotted tone="text-accent" />
            {t("circle.legend")}
          </li>
        ) : null}
      </ul>
    </section>
  );
};
