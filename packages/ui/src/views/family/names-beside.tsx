import { usePreference } from "@ui-sdk/react/preferences";
import type { TFunction } from "i18next";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  ViewTransition,
} from "react";
import type { ReactNode } from "react";

import { DataTable } from "../../components/data-table/data-table";
import type { DataTableColumn } from "../../components/data-table/data-table";
import { FoundText } from "../../components/found-text";
import { Highlight } from "../../components/highlight";
import { PersonAvatar } from "../../components/person-avatar";
import { openPersonMenu } from "../../components/person-menu";
import { PersonDates } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { useMediaQuery } from "../../lib/use-media-query";
import { namesPreference } from "../../state/settings";
import type { PersonRow } from "../persons/rows";
import { setNamed } from "../tree/picture/pointed";
import { useTreeEditing, useTreeHref, useTreeRootId } from "../tree/root";
import { useFamilyFilter } from "./filter";

/*
 * The list beside a picture (ADR 020, D-180): the same rows in the same
 * order, narrowed to the names. Pointing at a name marks the person in the
 * picture; pressing it does what pressing them there does.
 */

/** Below this a picture beside the names would be too narrow. */
const ROOM_QUERY = "(min-width: 1100px)";
/** From here on the names are there without being asked for. */
const WIDE_QUERY = "(min-width: 1400px)";

/** Whether there is room for the names, and whether they are shown. */
export const useNames = (): {
  fits: boolean;
  open: boolean;
  setOpen: (open: boolean) => void;
} => {
  const fits = useMediaQuery(ROOM_QUERY);
  const wide = useMediaQuery(WIDE_QUERY);
  const { value } = usePreference(namesPreference);
  const wanted = value === "auto" ? wide : value === "open";
  return {
    fits,
    open: fits && wanted,
    setOpen: (open) => {
      namesPreference.set(open ? "open" : "closed");
    },
  };
};

/**
 * The table of the list and the names beside a picture are one thing: from
 * one lens to the next the table narrows to its names, and widens again.
 */
export const NamesMorph = ({ children }: { children: ReactNode }) => (
  <ViewTransition default="none" name="family-names" share="names">
    {children}
  </ViewTransition>
);

const rowId = (row: PersonRow): string => row.id;
const personName = (row: PersonRow): string => row.name;
const point = (row: PersonRow | null): void => {
  setNamed(row?.id ?? null);
};

const nameColumn = (
  t: TFunction<"registers">
): DataTableColumn<PersonRow>[] => [
  {
    cell: (row) => (
      <span className="flex min-w-0 items-center gap-3">
        <PersonAvatar personId={row.id} size="md" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate leading-snug font-medium">
            <Highlight text={row.name} />
          </span>
          <FoundText id={row.id}>
            <PersonDates personId={row.id} />
          </FoundText>
        </span>
      </span>
    ),
    header: t("persons.columns.name"),
    id: "name",
    sortValue: (row) => row.name,
  },
];

const Names = () => {
  const { t } = useTranslation("registers");
  const editing = useTreeEditing();
  const rootId = useTreeRootId();
  const treeHref = useTreeHref();
  const { glideKey, rows, search, visible } = useFamilyFilter();
  const columns = useMemo(() => nameColumn(t), [t]);
  const hrefOf = useCallback((row: PersonRow) => treeHref(row.id), [treeHref]);
  // Who was pointed at when the names go is not any more.
  useEffect(
    () => () => {
      setNamed(null);
    },
    []
  );
  return (
    <DataTable
      columns={columns}
      defaultSort={{ columnId: "name", direction: "asc" }}
      empty={
        <p className="text-muted-foreground m-0 p-6 text-center text-sm">
          {t("persons.noMatch.title")}
        </p>
      }
      findText={personName}
      glideKey={glideKey}
      hrefOf={hrefOf}
      label={t("persons.title")}
      onPoint={point}
      onRowContextMenu={(row, event) => {
        openPersonMenu(row.id, event);
      }}
      rank={editing ? undefined : search?.rank}
      rowId={rowId}
      // The filter has no place while the tree is edited.
      rows={editing ? rows : visible}
      section="persons"
      selectedId={rootId}
    />
  );
};

/** The names at the start of every picture, where there is room for them. */
export const NamesBeside = () => {
  const { open } = useNames();
  const column = useRef<HTMLDivElement>(null);
  // Closing, the names stay until the column has gone.
  const [drawn, setDrawn] = useState(open);
  if (open && !drawn) {
    setDrawn(true);
  }
  useEffect((): (() => void) | undefined => {
    if (open) {
      return undefined;
    }
    let over = false;
    const leave = async (): Promise<void> => {
      const moves = column.current?.getAnimations() ?? [];
      await Promise.allSettled(
        moves.map(async ({ finished }) => await finished)
      );
      if (!over) {
        setDrawn(false);
      }
    };
    void leave();
    return () => {
      over = true;
    };
  }, [open]);
  return (
    <div
      className="urahn-names"
      data-open={open ? "" : undefined}
      inert={!open}
      ref={column}
    >
      {drawn ? (
        <NamesMorph>
          <div className="urahn-names-list">
            <Names />
          </div>
        </NamesMorph>
      ) : null}
    </div>
  );
};
