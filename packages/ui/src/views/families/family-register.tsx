import { Fragment, useCallback, useMemo } from "react";

import { openContextMenu } from "../../components/context-menu";
import { DataTable } from "../../components/data-table/data-table";
import type { DataTableColumn } from "../../components/data-table/data-table";
import { FoundText } from "../../components/found-text";
import { Highlight } from "../../components/highlight";
import { recordMenuActions } from "../../components/record-actions";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { rememberOrder } from "../../state/lists";
import { RowBox } from "../family/row-box";
import { partnersSortValue } from "./register";
import type { FamilyRow } from "./register";

interface FamilyRegisterProps {
  rows: readonly FamilyRow[];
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

/** Both partners as in the trees: two boxes and the line between them. */
const Couple = ({
  names,
  row,
}: {
  names: readonly string[];
  row: FamilyRow;
}) => {
  const { persons } = useSnapshot();
  return (
    <span className="urahn-couple">
      {row.partnerIds.map((personId, slot) => {
        const name = <Highlight text={names[slot] ?? ""} />;
        return (
          // oxlint-disable-next-line react/no-array-index-key -- the two partner slots are positional
          <Fragment key={slot}>
            {slot > 0 ? <span data-joint="">∞</span> : null}
            {personId ? (
              <RowBox
                name={name}
                personId={personId}
                sex={persons.get(personId)?.sex}
              />
            ) : (
              <span className="urahn-card" data-name-only="" data-row="">
                <span className="text-muted-foreground urahn-card-name">
                  {name}
                </span>
              </span>
            )}
          </Fragment>
        );
      })}
    </span>
  );
};

/** What a row shows, and under it by what the search found it. */
const PlaceCell = ({ row }: { row: FamilyRow }) => (
  <span className="flex min-w-0 flex-col">
    {row.place ? (
      <span className="truncate">
        <Highlight text={row.place} />
      </span>
    ) : null}
    <FoundText id={row.id} />
  </span>
);

/** The wedding, and under it what they are where that is not a marriage. */
const WeddingCell = ({ date, kind }: { date: string; kind: string }) => (
  <span className="flex min-w-0 flex-col">
    {date ? <span className="tabular-nums">{date}</span> : null}
    {kind ? (
      <span className="text-muted-foreground truncate text-xs" title={kind}>
        {kind}
      </span>
    ) : null}
  </span>
);

const coupleCell = (names: readonly string[], row: FamilyRow) => (
  <Couple names={names} row={row} />
);

const weddingCell = (date: string, kind: string) => (
  <WeddingCell date={date} kind={kind} />
);

const placeCell = (row: FamilyRow) => <PlaceCell row={row} />;

/** Sortable, virtualised list of all families. */
export const FamilyRegister = ({
  rows,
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
        cell: (row) => coupleCell(names(row), row),
        header: t("register.partners"),
        id: "partners",
        sortValue: partnersSortValue,
      },
      {
        cell: (row) =>
          weddingCell(
            labels.date(row.marriage?.dateValue, "short"),
            kindOf(row)
          ),
        header: t("register.marriage"),
        id: "marriage",
        sortValue: (row) => row.marriage?.dateSortMin,
        width: "11rem",
      },
      {
        cell: placeCell,
        header: t("register.place"),
        id: "place",
        sortValue: (row) => row.place || null,
        // The village stands in the cell, the whole chain of places here.
        title: (row) => labels.place(row.marriage?.placeId) || undefined,
        width: "14rem",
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
    [t, labels, names, kindOf]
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
      isBoxed
      minWidth="60rem"
      mobileRowHeight={137}
      section="families"
      onOrder={rememberFamilies}
      onRowContextMenu={(row, event) => {
        openContextMenu(recordMenuActions("family", row.id), event);
      }}
      rank={rank}
      rowId={(row) => row.id}
      rows={rows}
    />
  );
};
