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

interface DateAndPlaceProps {
  date: string;
  place: string;
}

const DateAndPlace = ({ date, place }: DateAndPlaceProps) => (
  <>
    <span className="tabular-nums">{date}</span>
    {place ? (
      <span className="text-muted-foreground">
        {date ? " · " : ""}
        <Highlight text={place} />
      </span>
    ) : null}
  </>
);

/** The same without a header above it: "* 1743 · Lindenthal". */
const signed = (sign: string, value: DateAndPlaceProps) =>
  value.date || value.place ? (
    <>
      {`${sign} `}
      <DateAndPlace {...value} />
    </>
  ) : null;

const NameCell = ({ row }: { row: PersonRow }) => (
  <span className="flex min-w-0 items-center gap-3">
    <span className="contents" data-carries={row.id}>
      <PersonAvatar
        morph={{ slot: REGISTER_SLOT }}
        personId={row.id}
        size="md"
      />
    </span>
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
): DataTableColumn<PersonRow>[] => {
  const at = (
    date: PersonRow["birthDate"],
    placeId: PersonRow["birthPlaceId"]
  ): DateAndPlaceProps => ({
    date: labels.date(date, "short"),
    place: labels.shortPlace(placeId),
  });
  const birth = (row: PersonRow) => at(row.birthDate, row.birthPlaceId);
  const death = (row: PersonRow) => at(row.deathDate, row.deathPlaceId);
  return [
    {
      cell: (row) => <NameCell row={row} />,
      header: t("persons.columns.name"),
      id: "name",
      sortValue: (row) => row.name,
      // Room for a long name; the relatives take what is left.
      width: "25%",
    },
    {
      cell: (row) => <DateAndPlace {...birth(row)} />,
      mobileCell: (row) => signed("*", birth(row)),
      header: t("persons.columns.born"),
      id: "born",
      sortValue: (row) => row.birthSort,
      title: (row) => labels.place(row.birthPlaceId) || undefined,
      width: "16.5%",
    },
    {
      cell: (row) => <DateAndPlace {...death(row)} />,
      mobileCell: (row) => signed("†", death(row)),
      header: t("persons.columns.died"),
      id: "died",
      sortValue: (row) => row.deathSort,
      title: (row) => labels.place(row.deathPlaceId) || undefined,
      width: "16.5%",
    },
    {
      align: "end",
      cell: (row) => <span className="tabular-nums">{formatAge(row)}</span>,
      header: t("persons.columns.age"),
      hideOnMobile: true,
      id: "age",
      sortValue: (row) => row.ageAtDeath,
      width: "4.75rem",
    },
    {
      cell: (row) => row.relatives,
      header: t("persons.columns.relatives"),
      hideOnMobile: true,
      id: "relatives",
      sortValue: (row) => row.relatives,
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
      width: "5.75rem",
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
      width: "7rem",
    },
  ];
};
