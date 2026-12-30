import { birthOf, deathOf, displayName } from "@urahn/core";
import {
  DataTable,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Page,
  PersonAvatar,
  PersonText,
  REGISTER_SLOT,
  openPersonMenu,
  rememberOrder,
  useLabels,
  useSnapshot,
  useTranslation,
  useTreeStore,
} from "@urahn/ui/extension";
import type { DataTableColumn } from "@urahn/ui/extension";
import type { TFunction } from "i18next";
import { SearchCheckIcon } from "lucide-react";
import { useMemo } from "react";

import { startedFind, useFindState } from "../find/finds";
import type { Find } from "../find/machine";
import { researchLeadsOf } from "../research/leads";
import type { ResearchLead } from "../research/leads";

interface LeadRow extends ResearchLead {
  name: string;
  /** Of the birth, else of the death. */
  place: string;
  find: Find | undefined;
}

const rowId = (row: LeadRow): string => row.personId;
const rowName = (row: LeadRow): string => row.name;

/** The profile's arrows then lead through this list. */
const rememberLeads = (rows: readonly LeadRow[]): void => {
  rememberOrder("persons", rows.map(rowId));
};

const MISSING = { F: "father", M: "mother", U: "one", X: "one" } as const;

const missingText = (
  t: TFunction<"atelier">,
  { knownParent }: LeadRow
): string => t(`leads.missing.${knownParent ? MISSING[knownParent] : "both"}`);

/** Beside the years: where the person lived and who can be compared. */
const cluesText = (
  t: TFunction<"atelier">,
  { place, relativeCount }: LeadRow
): string =>
  [place, relativeCount > 0 && t("leads.relatives", { count: relativeCount })]
    .filter(Boolean)
    .join(" · ");

/** How the search for the person went. */
const SearchState = ({ find }: { find: Find }) => {
  const { t } = useTranslation("atelier");
  const state = useFindState(find);
  if (state.matches("searching")) {
    return t("leads.search.searching");
  }
  if (state.matches("failed")) {
    return t("leads.search.failed");
  }
  if (!state.matches("found")) {
    return null;
  }
  const { matches, notices } = state.context.result;
  const count = matches.length + notices.length;
  return count > 0
    ? t("leads.search.found", { count })
    : t("leads.search.nothing");
};

const leadColumns = (t: TFunction<"atelier">): DataTableColumn<LeadRow>[] => [
  {
    cell: ({ personId }) => (
      <span className="flex min-w-0 items-center gap-3">
        <PersonAvatar
          morph={{ slot: REGISTER_SLOT }}
          personId={personId}
          size="md"
        />
        <PersonText morphSlot={REGISTER_SLOT} personId={personId} />
      </span>
    ),
    header: t("leads.columns.name"),
    id: "name",
    width: "36%",
  },
  {
    cell: (row) => missingText(t, row),
    header: t("leads.columns.missing"),
    id: "missing",
    mobileCell: (row) =>
      `${t("leads.columns.missing")}: ${missingText(t, row)}`,
    width: "9rem",
  },
  {
    cell: (row) => (
      <span className="text-muted-foreground">{cluesText(t, row)}</span>
    ),
    header: t("leads.columns.clues"),
    id: "clues",
    title: (row) => cluesText(t, row),
  },
  {
    cell: ({ find }) => (find ? <SearchState find={find} /> : null),
    header: t("leads.columns.search"),
    id: "search",
    width: "11rem",
  },
];

/**
 * The persons a search for relatives is worth starting for, the most
 * promising first (Atelier ADR 001). The tree alone says so, and nothing is asked
 * of a source here: a row leads to the person, where the search starts.
 */
const LeadsPage = () => {
  const { t } = useTranslation("atelier");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const store = useTreeStore();
  const unnamed = t("common:unnamedPerson");
  const rows = useMemo(
    () =>
      researchLeadsOf(snapshot).map((lead) => ({
        ...lead,
        find: startedFind(store, lead.personId),
        name: displayName(snapshot, lead.personId) || unnamed,
        place: labels.shortPlace(
          birthOf(snapshot, lead.personId)?.placeId ??
            deathOf(snapshot, lead.personId)?.placeId
        ),
      })),
    [snapshot, labels, store, unnamed]
  );
  const columns = useMemo(() => leadColumns(t), [t]);
  const title = t("leads.title");
  return (
    <Page
      subtitle={t("common:count.persons", { count: rows.length })}
      title={title}
      toolbar={
        <p className="text-muted-foreground m-0 text-sm">{t("leads.intro")}</p>
      }
      variant="flush"
    >
      <div className="absolute inset-0">
        <DataTable
          columns={columns}
          empty={
            <Empty>
              <EmptyHeader>
                <EmptyMedia>
                  <SearchCheckIcon />
                </EmptyMedia>
                <EmptyTitle>{t("leads.empty.title")}</EmptyTitle>
                <EmptyDescription>
                  {t("leads.empty.description")}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          }
          findText={rowName}
          label={title}
          minWidth="52rem"
          onOrder={rememberLeads}
          onRowContextMenu={(row, event) => {
            openPersonMenu(row.personId, event);
          }}
          rowId={rowId}
          rows={rows}
          section="persons"
        />
      </div>
    </Page>
  );
};

export default LeadsPage;
