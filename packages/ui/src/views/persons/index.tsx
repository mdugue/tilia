import { Button } from "@ui-sdk/react/button";
import { UserPlusIcon, UsersIcon } from "lucide-react";
import { useDeferredValue, useMemo, useRef, useState } from "react";

import { DataTable } from "../../components/data-table/data-table";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../components/empty";
import { EmptyPicture } from "../../components/empty-picture";
import { PresetBar } from "../../components/filters/filter-bar";
import { ActionLabel, Page } from "../../components/page";
import { openPersonMenu } from "../../components/person-menu";
import { useTranslation } from "../../i18n";
import { CommandButton } from "../../keys/command-button";
import { useLabels } from "../../lib/labels";
import { rememberOrder } from "../../state/lists";
import { openNewPerson } from "../../state/ui";
import type { LensChrome } from "../family/chrome";
import { useFamilyFilter } from "../family/filter";
import { ListGroup } from "../family/list-group";
import { isCarried, useCarried } from "../tree/carry";
import { personColumns } from "./columns";
import { personPresets } from "./filters";
import type { PersonRow } from "./rows";
import { SpellingHints } from "./spelling-hints";

const rowId = (row: PersonRow): string => row.id;
const personName = (row: PersonRow): string => row.name;

const rememberPersons = (rows: readonly PersonRow[]): void => {
  rememberOrder(
    "persons",
    rows.map((row) => row.id)
  );
};

/**
 * The list of everybody: the shared search and filters, preset views and a
 * sortable table. The person in the centre is marked, and a row opens its
 * person's page.
 */
export const PersonsList = ({
  chrome,
  rootId,
}: {
  chrome: LensChrome;
  rootId: string;
}) => {
  const { t } = useTranslation("registers");
  const labels = useLabels();
  const { canReset, context, glideKey, query, reset, rows, search, visible } =
    useFamilyFilter();
  const table = useRef<HTMLDivElement>(null);
  useCarried(table, "[data-glide]");
  // Out of a picture the list goes to the person in its middle, and to
  // another one put there; opened by itself it begins at the top.
  // oxlint-disable-next-line react/hook-use-state -- how the list was opened, never set again
  const [opened] = useState(() => (isCarried() ? null : rootId));
  const searched = useDeferredValue(query);
  const presets = useMemo(() => personPresets(t), [t]);
  const columns = useMemo(() => personColumns(t, labels), [t, labels]);

  const newPerson = (
    <CommandButton
      command="list.new"
      data-variant="solid"
      label={t("persons.new")}
      run={openNewPerson}
    >
      <UserPlusIcon aria-hidden="true" />
      <ActionLabel>{t("persons.new")}</ActionLabel>
    </CommandButton>
  );

  const empty =
    rows.length === 0 ? (
      <Empty>
        <EmptyHeader>
          <EmptyPicture motif="persons" />
          <EmptyTitle>{t("persons.empty.title")}</EmptyTitle>
          <EmptyDescription>{t("persons.empty.description")}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>{newPerson}</EmptyContent>
      </Empty>
    ) : (
      <Empty>
        <EmptyHeader>
          <EmptyMedia>
            <UsersIcon />
          </EmptyMedia>
          <EmptyTitle>{t("persons.noMatch.title")}</EmptyTitle>
          <EmptyDescription>
            {t("persons.noMatch.description")}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          {canReset ? (
            <Button onClick={reset}>{t("table.resetFilters")}</Button>
          ) : null}
        </EmptyContent>
      </Empty>
    );

  return (
    <Page
      {...chrome}
      actions={newPerson}
      toolbar={
        <>
          {chrome.toolbar}
          <div className="flex min-w-0 basis-full items-center gap-2 max-md:flex-wrap">
            <ListGroup />
            <PresetBar context={context} presets={presets} />
          </div>
          <SpellingHints query={searched} />
        </>
      }
      variant="flush"
    >
      <div className="absolute inset-0" ref={table}>
        <DataTable
          glideKey={glideKey}
          columns={columns}
          findText={personName}
          defaultSort={{ columnId: "name", direction: "asc" }}
          empty={empty}
          label={t("persons.title")}
          minWidth="60rem"
          onOrder={rememberPersons}
          section="persons"
          onRowContextMenu={(row, event) => {
            openPersonMenu(row.id, event);
          }}
          rank={search?.rank}
          rowId={rowId}
          rows={visible}
          reveal={rootId !== opened}
          selectedId={rootId}
        />
      </div>
    </Page>
  );
};
