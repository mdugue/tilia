import type { TFunction } from "i18next";

import type { DataTableColumn } from "../../components/data-table/data-table";
import { Highlight } from "../../components/highlight";
import { PersonAvatar } from "../../components/person-avatar";
import { PersonTextView } from "../../components/person-text";
import type { useLabels } from "../../lib/labels";
import { formatAge } from "./rows";
import type { PersonRow } from "./rows";

type Labels = ReturnType<typeof useLabels>;

/** The register row as the place a person page opens from (`Morph`). */
export const REGISTER_SLOT = "register";

const DateAndPlace = ({ date, place }: { date: string; place: string }) => (
  <>
    <span className="tabular-nums">{date}</span>
    {place ? (
      <span className="text-muted-foreground">
        {date ? " · " : ""}
        {place}
      </span>
    ) : null}
  </>
);

const NameCell = ({ row }: { row: PersonRow }) => (
  <span className="flex min-w-0 items-center gap-3">
    <PersonAvatar morph={{ slot: REGISTER_SLOT }} personId={row.id} size="md" />
    {/* "Lindner, Johann" here, "Johann Lindner" there: the name does not travel. */}
    <PersonTextView name={<Highlight text={row.name} />} sex={row.sex} />
  </span>
);

const countText = (count: number): string => (count > 0 ? String(count) : "");

export const personColumns = (
  t: TFunction<"registers">,
  labels: Labels
): DataTableColumn<PersonRow>[] => [
  {
    cell: (row) => <NameCell row={row} />,
    header: t("persons.columns.name"),
    id: "name",
    sortValue: (row) => row.name,
  },
  {
    cell: (row) => (
      <DateAndPlace
        date={labels.date(row.birthDate, "short")}
        place={labels.place(row.birthPlaceId, 1)}
      />
    ),
    header: t("persons.columns.born"),
    id: "born",
    sortValue: (row) => row.birthSort,
    width: "17%",
  },
  {
    cell: (row) => (
      <DateAndPlace
        date={labels.date(row.deathDate, "short")}
        place={labels.place(row.deathPlaceId, 1)}
      />
    ),
    header: t("persons.columns.died"),
    id: "died",
    sortValue: (row) => row.deathSort,
    width: "17%",
  },
  {
    align: "end",
    cell: (row) => <span className="tabular-nums">{formatAge(row)}</span>,
    header: t("persons.columns.age"),
    hideOnMobile: true,
    id: "age",
    sortValue: (row) => row.ageAtDeath,
    width: "5.5rem",
  },
  {
    cell: (row) => row.relatives,
    header: t("persons.columns.relatives"),
    hideOnMobile: true,
    id: "relatives",
    sortValue: (row) => row.relatives,
    width: "17%",
  },
  {
    align: "end",
    cell: (row) => (
      <span className="tabular-nums">{countText(row.childCount)}</span>
    ),
    header: t("persons.columns.children"),
    hideOnMobile: true,
    id: "children",
    sortValue: (row) => row.childCount,
    width: "6.5rem",
  },
  {
    align: "end",
    cell: (row) => (
      <span className="tabular-nums">{countText(row.citationCount)}</span>
    ),
    header: t("persons.columns.citations"),
    hideOnMobile: true,
    id: "citations",
    sortValue: (row) => row.citationCount,
    width: "6.5rem",
  },
];
