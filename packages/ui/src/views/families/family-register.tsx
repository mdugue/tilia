import { useMemo } from "react";

import { openContextMenu } from "../../components/context-menu";
import { DataTable } from "../../components/data-table/data-table";
import type { DataTableColumn } from "../../components/data-table/data-table";
import { PersonAvatar } from "../../components/person-avatar";
import { recordMenuActions } from "../../components/record-actions";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import type { FamilyRow } from "./register";

interface FamilyRegisterProps {
  rows: readonly FamilyRow[];
  selectedId: string | null;
  onSelect: (familyId: string) => void;
  /** Only the key columns, while the detail pane takes half the width. */
  compact: boolean;
}

const COMPACT_COLUMNS = new Set(["partners", "marriage", "children"]);

/** Both partners' faces, overlapping, in front of their names. */
const partnersCell = (row: FamilyRow, text: string) => (
  <span className="flex min-w-0 items-center gap-3">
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
    <span className="truncate font-medium">{text}</span>
  </span>
);

/** Sortable, virtualised list of all families. */
export const FamilyRegister = ({
  rows,
  selectedId,
  onSelect,
  compact,
}: FamilyRegisterProps) => {
  const { t } = useTranslation("families");
  const labels = useLabels();
  const columns = useMemo((): DataTableColumn<FamilyRow>[] => {
    const partners = (row: FamilyRow): string =>
      row.partnerNames
        .map((name, index) => {
          const fallback = row.partnerIds[index]
            ? t("common:unnamed")
            : t("unknownPartner");
          return name || fallback;
        })
        .join(" ∞ ");
    return [
      {
        cell: (row) => partnersCell(row, partners(row)),
        header: t("register.partners"),
        id: "partners",
        sortValue: (row) => row.partnerNames.join(" ").trim() || null,
      },
      {
        cell: (row) => t(`domain:familyType.${row.type}`),
        header: t("register.type"),
        hideOnMobile: true,
        id: "type",
        sortValue: (row) => t(`domain:familyType.${row.type}`),
        width: "10rem",
      },
      {
        cell: (row) => labels.date(row.marriage?.dateValue, "short"),
        header: t("register.marriage"),
        id: "marriage",
        sortValue: (row) => row.marriage?.dateSortMin,
        width: "8rem",
      },
      {
        cell: (row) => row.place,
        header: t("register.place"),
        id: "place",
        sortValue: (row) => row.place || null,
        width: "13rem",
      },
      {
        align: "end",
        cell: (row) => String(row.childCount),
        header: t("register.children"),
        id: "children",
        sortValue: (row) => row.childCount,
        width: "5.5rem",
      },
    ];
  }, [t, labels]);

  const visible = useMemo(
    () =>
      compact
        ? columns.filter((column) => COMPACT_COLUMNS.has(column.id))
        : columns,
    [columns, compact]
  );

  return (
    <DataTable
      columns={visible}
      defaultSort={{ columnId: "partners", direction: "asc" }}
      empty={
        <p className="text-muted-foreground px-6 py-10 text-center text-sm">
          {t("register.noMatch")}
        </p>
      }
      label={t("title")}
      minWidth={compact ? "22rem" : "50rem"}
      onRowAction={(row) => {
        onSelect(row.id);
      }}
      onRowContextMenu={(row, event) => {
        openContextMenu(recordMenuActions("family", row.id), event);
      }}
      rowId={(row) => row.id}
      rows={rows}
      selectedId={selectedId}
    />
  );
};
