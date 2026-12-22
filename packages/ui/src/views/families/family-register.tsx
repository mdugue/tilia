import { useCallback, useMemo } from "react";
import type { ReactNode } from "react";

import { openContextMenu } from "../../components/context-menu";
import { DataTable } from "../../components/data-table/data-table";
import type { DataTableColumn } from "../../components/data-table/data-table";
import { FoundText } from "../../components/found-text";
import { Highlight } from "../../components/highlight";
import { Morph, registerMorph } from "../../components/morph";
import { PersonAvatar } from "../../components/person-avatar";
import { recordMenuActions } from "../../components/record-actions";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { rememberOrder } from "../../state/lists";
import { partnersSortValue } from "./register";
import type { FamilyRow } from "./register";

interface FamilyRegisterProps {
  rows: readonly FamilyRow[];
  onSelect: (familyId: string) => void;
  /** How good each hit of the search is: better ones first. */
  rank?: (row: FamilyRow) => number;
  /** See `DataTable`'s `glideKey`. */
  glideKey?: unknown;
}

const rememberFamilies = (rows: readonly FamilyRow[]): void => {
  rememberOrder(
    "families",
    rows.map((row) => row.id)
  );
};

/** Both partners' faces, overlapping, in front of their names. */
const partnersCell = (row: FamilyRow, names: ReactNode, kind: string) => (
  <span className="flex min-w-0 items-center gap-3">
    <Morph at={registerMorph("families", row.id)} part="figure">
      <span className="flex shrink-0 -space-x-2">
        {row.partnerIds.map((personId, slot) =>
          personId ? (
            <PersonAvatar
              className="ring-background ring-2"
              key={personId}
              personId={personId}
              size="md"
            />
          ) : (
            <span
              aria-hidden="true"
              className="bg-muted text-muted-foreground ring-background inline-flex size-9 items-center justify-center rounded-full text-sm ring-2"
              // oxlint-disable-next-line react/no-array-index-key -- the two partner slots are positional
              key={slot}
            >
              ?
            </span>
          )
        )}
      </span>
    </Morph>
    <span className="flex min-w-0 flex-col">
      <span className="flex min-w-0 items-baseline gap-2">
        <Morph at={registerMorph("families", row.id)} part="title">
          <span className="min-w-0 truncate font-medium">{names}</span>
        </Morph>
        {kind ? (
          <span className="text-muted-foreground shrink-0 text-xs">{kind}</span>
        ) : null}
      </span>
      <FoundText id={row.id} />
    </span>
  </span>
);

/** On a phone each partner has a line, so that neither name is cut short. */
const partnerLines = (names: readonly string[]) =>
  names.map((name, slot) => (
    // oxlint-disable-next-line react/no-array-index-key -- the two partner slots are positional
    <span className="block truncate leading-tight" key={slot}>
      {slot > 0 ? <span className="text-muted-foreground">∞ </span> : null}
      <Highlight text={name} />
    </span>
  ));

/** The village first; the whole chain of places in its title. */
const placeCell = (row: FamilyRow, chain: string) => (
  <span title={chain}>
    <Highlight text={row.place} />
  </span>
);

/** Sortable, virtualised list of all families. */
export const FamilyRegister = ({
  rows,
  onSelect,
  rank,
  glideKey,
}: FamilyRegisterProps) => {
  const { t } = useTranslation("families");
  const labels = useLabels();
  const names = useCallback(
    (row: FamilyRow): string[] =>
      row.partnerNames.map((name, index) => {
        const fallback = row.partnerIds[index]
          ? t("common:unnamed")
          : t("unknownPartner");
        return name || fallback;
      }),
    [t]
  );
  const partners = useCallback(
    (row: FamilyRow): string => names(row).join(" ∞ "),
    [names]
  );
  // A marriage is what almost every family is, and "unknown" what most
  // imported ones are: only another kind is said, beside the names.
  const kindOf = useCallback(
    (row: FamilyRow): string =>
      row.type === "marriage" || row.type === "unknown"
        ? ""
        : t(`domain:familyType.${row.type}`),
    [t]
  );
  const columns = useMemo(
    (): DataTableColumn<FamilyRow>[] => [
      {
        cell: (row) =>
          partnersCell(row, <Highlight text={partners(row)} />, kindOf(row)),
        header: t("register.partners"),
        id: "partners",
        mobileCell: (row) => partnersCell(row, partnerLines(names(row)), ""),
        sortValue: partnersSortValue,
      },
      {
        cell: (row) => labels.date(row.marriage?.dateValue, "short"),
        header: t("register.marriage"),
        id: "marriage",
        mobileCell: (row) =>
          [kindOf(row), labels.date(row.marriage?.dateValue, "short")]
            .filter(Boolean)
            .join(" "),
        sortValue: (row) => row.marriage?.dateSortMin,
        width: "8rem",
      },
      {
        cell: (row) => placeCell(row, labels.place(row.marriage?.placeId)),
        header: t("register.place"),
        id: "place",
        mobileCell: (row) => row.place || null,
        sortValue: (row) => row.place || null,
        width: "16rem",
      },
      {
        align: "end",
        cell: (row) => String(row.childCount),
        header: t("register.children"),
        id: "children",
        mobileCell: (row) =>
          t("page.figures.children", { count: row.childCount }),
        sortValue: (row) => row.childCount,
        width: "6.5rem",
      },
    ],
    [t, labels, partners, names, kindOf]
  );

  return (
    <DataTable
      columns={columns}
      findText={partners}
      glideKey={glideKey}
      defaultSort={{ columnId: "partners", direction: "asc" }}
      empty={
        <p className="text-muted-foreground px-6 py-10 text-center text-sm">
          {t("register.noMatch")}
        </p>
      }
      label={t("title")}
      minWidth="50rem"
      mobileRowHeight={88}
      morphSection="families"
      onOrder={rememberFamilies}
      onRowAction={(row) => {
        onSelect(row.id);
      }}
      onRowContextMenu={(row, event) => {
        openContextMenu(recordMenuActions("family", row.id), event);
      }}
      rank={rank}
      rowId={(row) => row.id}
      rows={rows}
    />
  );
};
