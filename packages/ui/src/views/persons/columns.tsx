import type { TFunction } from "i18next";

import type { DataTableColumn } from "../../components/data-table/data-table";
import { FoundText } from "../../components/found-text";
import { Highlight } from "../../components/highlight";
import { REGISTER_SLOT } from "../../components/morph";
import { PersonAvatar } from "../../components/person-avatar";
import { PersonTextView } from "../../components/person-text";
import type { useLabels } from "../../lib/labels";
import { formatAge } from "./rows";
import type { PersonRow } from "./rows";

type Labels = ReturnType<typeof useLabels>;

const DateAndPlace = ({
  date,
  place,
  title,
}: {
  date: string;
  place: string;
  title: string;
}) => (
  <>
    <span className="tabular-nums">{date}</span>
    {place ? (
      <span className="text-muted-foreground" title={title}>
        {date ? " · " : ""}
        <Highlight text={place} />
      </span>
    ) : null}
  </>
);

const NameCell = ({ row }: { row: PersonRow }) => (
  <span className="flex min-w-0 items-center gap-3">
    <PersonAvatar morph={{ slot: REGISTER_SLOT }} personId={row.id} size="md" />
    <span className="flex min-w-0 flex-col">
      <PersonTextView
        morph={{ id: row.id, section: "persons", slot: REGISTER_SLOT }}
        name={<Highlight text={row.name} />}
        sex={row.sex}
      />
      <FoundText id={row.id} />
    </span>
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
        place={labels.shortPlace(row.birthPlaceId)}
        title={labels.place(row.birthPlaceId)}
      />
    ),
    header: t("persons.columns.born"),
    id: "born",
    sortValue: (row) => row.birthSort,
    width: "20%",
  },
  {
    cell: (row) => (
      <DateAndPlace
        date={labels.date(row.deathDate, "short")}
        place={labels.shortPlace(row.deathPlaceId)}
        title={labels.place(row.deathPlaceId)}
      />
    ),
    header: t("persons.columns.died"),
    id: "died",
    sortValue: (row) => row.deathSort,
    width: "20%",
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
