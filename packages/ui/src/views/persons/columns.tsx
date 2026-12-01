import type { TFunction } from "i18next";

import type { DataTableColumn } from "../../components/data-table/data-table";
import { Excerpt, Highlight } from "../../components/highlight";
import { PersonAvatar } from "../../components/person-avatar";
import { PersonTextView } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { formatAge } from "./rows";
import type { PersonRow } from "./rows";
import type { PersonFind, PersonText } from "./search";

type Labels = ReturnType<typeof useLabels>;

/** The register row as the place a person page opens from (`Morph`). */
export const REGISTER_SLOT = "register";

const DateAndPlace = ({ date, place }: { date: string; place: string }) => (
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

/** Where the search found something the row does not show, and what. */
const FoundLine = ({ text }: { text: PersonText }) => {
  const { t } = useTranslation("registers");
  const labels = useLabels();
  const { events } = useSnapshot();
  const event =
    text.origin.kind === "event" ? events.get(text.origin.eventId) : undefined;
  const origin = event
    ? labels.event(event)
    : t(`search.origin.${text.origin.kind === "note" ? "note" : "citation"}`);
  return (
    <span className="text-muted-foreground truncate text-xs font-normal">
      <span className="text-foreground font-medium">{origin}</span>
      {" · "}
      <Excerpt text={text.text} />
    </span>
  );
};

const NameCell = ({ row, found }: { row: PersonRow; found?: PersonText }) => (
  <span className="flex min-w-0 items-center gap-3">
    <PersonAvatar morph={{ slot: REGISTER_SLOT }} personId={row.id} size="md" />
    <span className="flex min-w-0 flex-col">
      {/* "Lindner, Johann" here, "Johann Lindner" there: the name does not travel. */}
      <PersonTextView name={<Highlight text={row.name} />} sex={row.sex} />
      {found ? <FoundLine text={found} /> : null}
    </span>
  </span>
);

const countText = (count: number): string => (count > 0 ? String(count) : "");

export const personColumns = (
  t: TFunction<"registers">,
  labels: Labels,
  finds: ReadonlyMap<string, PersonFind>
): DataTableColumn<PersonRow>[] => [
  {
    cell: (row) => (
      <NameCell found={finds.get(row.id)?.text ?? undefined} row={row} />
    ),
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
