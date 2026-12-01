import { describeKinship, kinshipTerm } from "@tilia/core";
import type { Kinship, ParentRelation } from "@tilia/core";
import { HeartIcon } from "lucide-react";
import { Fragment, useMemo } from "react";

import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { buildPathDiagram, isMarkedRelation, rowKinship } from "./model";
import type { DiagramRow } from "./model";

interface Ends {
  kinship: Kinship;
  fromId: string;
  toId: string;
}

type RowPosition = Pick<DiagramRow, "up" | "down" | "lineageId">;

/** What the person is called in the diagram, relative to A. */
const useCaption = ({ kinship, fromId, toId }: Ends) => {
  const { t } = useTranslation("kinship");
  const snapshot = useSnapshot();
  const locale = useLocale();
  return (personId: string, row: RowPosition): string => {
    if (personId === fromId) {
      return t("personA");
    }
    if (personId === toId) {
      return describeKinship(kinship, snapshot, locale);
    }
    if (personId !== row.lineageId) {
      return t("path.partner");
    }
    const step = rowKinship(kinship, row);
    const sex = snapshot.persons.get(personId)?.sex ?? "U";
    return step ? kinshipTerm(step, { sex }, locale) : "";
  };
};

interface PersonCardProps {
  personId: string;
  caption: string;
  marker: "A" | "B" | null;
}

const PersonCard = ({ personId, caption, marker }: PersonCardProps) => (
  <div className="border-border bg-elevated flex max-w-full min-w-0 flex-col rounded-xl border p-1">
    <PersonChip personId={personId} />
    {caption || marker ? (
      <span className="text-muted-foreground flex items-center gap-1.5 px-2 pb-1 text-xs">
        {marker ? (
          <span className="bg-primary text-primary-foreground rounded px-1 font-semibold">
            {marker}
          </span>
        ) : null}
        <span className="truncate">{caption}</span>
      </span>
    ) : null}
  </div>
);

const PartnerLink = () => {
  const { t } = useTranslation("kinship");
  return (
    <span className="text-muted-foreground flex shrink-0 items-center gap-0.5">
      <span aria-hidden="true" className="bg-input h-px w-2" />
      <HeartIcon aria-hidden="true" className="size-3.5" />
      <span className="sr-only">{t("path.partnerLink")}</span>
      <span aria-hidden="true" className="bg-input h-px w-2" />
    </span>
  );
};

/** Vertical parent link; adoptive, foster and similar links are labelled. */
const ParentLink = ({ relation }: { relation: ParentRelation | null }) => {
  const { t } = useTranslation("kinship");
  return (
    <div className="flex flex-col items-center">
      <span aria-hidden="true" className="bg-input h-4 w-px" />
      {isMarkedRelation(relation) ? (
        <>
          <span className="border-warning bg-warning-soft text-warning rounded-full border px-2 text-xs">
            {t(`domain:parentRelation.${relation}`)}
          </span>
          <span aria-hidden="true" className="bg-input h-2 w-px" />
        </>
      ) : (
        <span className="sr-only">{t("path.parentLink")}</span>
      )}
    </div>
  );
};

interface PersonRowProps {
  personIds: string[];
  position: (personId: string) => RowPosition;
  ends: Ends;
}

const PersonRow = ({ personIds, position, ends }: PersonRowProps) => {
  const caption = useCaption(ends);
  const markerOf = (personId: string): "A" | "B" | null => {
    if (personId === ends.fromId) {
      return "A";
    }
    return personId === ends.toId ? "B" : null;
  };
  return (
    <div className="flex max-w-full flex-wrap items-center justify-center gap-1">
      {personIds.map((personId, index) => (
        <Fragment key={personId}>
          {index > 0 ? <PartnerLink /> : null}
          <PersonCard
            caption={caption(personId, position(personId))}
            marker={markerOf(personId)}
            personId={personId}
          />
        </Fragment>
      ))}
    </div>
  );
};

interface BranchProps {
  rows: DiagramRow[];
  label: string;
  ends: Ends;
}

const Branch = ({ rows, label, ends }: BranchProps) => (
  <ol aria-label={label} className="flex min-w-0 flex-col items-center">
    {rows.map((row) => (
      <li
        className="flex max-w-full min-w-0 flex-col items-center"
        key={row.lineageId}
      >
        <ParentLink relation={row.relationUp} />
        <PersonRow ends={ends} personIds={row.personIds} position={() => row} />
      </li>
    ))}
  </ol>
);

/**
 * The exact path as a "V": the common ancestors on top, A's line on the
 * left, B's line on the right. Partner hops sit side by side in one row.
 */
export const PathDiagramView = (ends: Ends) => {
  const { t } = useTranslation("kinship");
  const labels = useLabels();
  const { kinship, fromId, toId } = ends;
  const diagram = useMemo(
    () => buildPathDiagram(kinship, fromId),
    [kinship, fromId]
  );
  const topUp = (diagram.left[0]?.up ?? -1) + 1;
  const forked = diagram.left.length > 0 && diagram.right.length > 0;
  return (
    <div className="border-border bg-surface flex flex-col items-center rounded-lg border p-3 md:p-4">
      <PersonRow
        ends={ends}
        personIds={diagram.top}
        position={(personId) => ({ down: 0, lineageId: personId, up: topUp })}
      />
      {forked ? (
        <div
          aria-hidden="true"
          className="border-input mt-2 h-2 w-1/2 rounded-t-md border-x border-t"
        />
      ) : null}
      <div
        className={
          forked
            ? "grid w-full grid-cols-2 gap-x-2 md:gap-x-6"
            : "flex w-full justify-center"
        }
      >
        {diagram.left.length > 0 ? (
          <Branch
            ends={ends}
            label={t("path.branch", { name: labels.person(fromId) })}
            rows={diagram.left}
          />
        ) : null}
        {diagram.right.length > 0 ? (
          <Branch
            ends={ends}
            label={t("path.branch", { name: labels.person(toId) })}
            rows={diagram.right}
          />
        ) : null}
      </div>
    </div>
  );
};
