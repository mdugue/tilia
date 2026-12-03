import { buildPathDiagram, relationTerm } from "@tilia/core";
import type {
  DiagramPerson,
  DiagramRow,
  ParentRelation,
  Relation,
} from "@tilia/core";
import { HeartIcon } from "lucide-react";
import { Fragment, useMemo } from "react";

import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";

const MARKERS = { alter: "B", apex: null, ego: "A", link: null } as const;

interface PersonCardProps {
  personId: string;
  caption: string;
  marker: "A" | "B" | null;
}

const PersonCard = ({ personId, caption, marker }: PersonCardProps) => (
  <div className="border-border bg-elevated flex max-w-full min-w-0 flex-col rounded-xl border p-1">
    <PersonChip morphSlot="kinship-path" personId={personId} />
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
      {relation ? (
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

/** One generation; each person is named by what they are to person A. */
const PersonRow = ({ persons }: { persons: DiagramPerson[] }) => {
  const { t } = useTranslation("kinship");
  const locale = useLocale();
  return (
    <div className="flex max-w-full flex-wrap items-center justify-center gap-1">
      {persons.map((person, index) => (
        <Fragment key={person.personId}>
          {index > 0 ? <PartnerLink /> : null}
          <PersonCard
            caption={
              person.role === "ego"
                ? t("personA")
                : relationTerm(person.path, locale)
            }
            marker={MARKERS[person.role]}
            personId={person.personId}
          />
        </Fragment>
      ))}
    </div>
  );
};

const Branch = ({ rows, label }: { rows: DiagramRow[]; label: string }) => (
  <ol aria-label={label} className="flex min-w-0 flex-col items-center">
    {rows.map((row) => (
      <li
        className="flex max-w-full min-w-0 flex-col items-center"
        key={row.lineageId}
      >
        <ParentLink relation={row.relationUp} />
        <PersonRow persons={row.persons} />
      </li>
    ))}
  </ol>
);

/**
 * The exact path as a "V": the common ancestors on top, A's line on the
 * left, B's line on the right. Partner hops sit side by side in one row.
 */
export const PathDiagramView = ({ relation }: { relation: Relation }) => {
  const { t } = useTranslation("kinship");
  const labels = useLabels();
  const diagram = useMemo(() => buildPathDiagram(relation), [relation]);
  const { fromId, toId } = diagram;
  const forked = diagram.left.length > 0 && diagram.right.length > 0;
  return (
    <div className="border-border bg-surface flex flex-col items-center rounded-lg border p-3 md:p-4">
      <PersonRow persons={diagram.top} />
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
            label={t("path.branch", { name: labels.person(fromId) })}
            rows={diagram.left}
          />
        ) : null}
        {diagram.right.length > 0 ? (
          <Branch
            label={t("path.branch", { name: labels.person(toId) })}
            rows={diagram.right}
          />
        ) : null}
      </div>
    </div>
  );
};
