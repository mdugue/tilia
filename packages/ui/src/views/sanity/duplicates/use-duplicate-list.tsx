import { Button } from "@ui-sdk/react/button";
import type { SanityIssue } from "@urahn/core";
import { CircleCheckIcon, FilterXIcon } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { SearchField } from "../../../components/data-table/toolbar";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../../components/empty";
import { PresetBar } from "../../../components/filters/filter-bar";
import { valueIs } from "../../../components/filters/model";
import {
  updateRegisterFilter,
  useFilteredRows,
  useRegisterFilter,
} from "../../../components/filters/store";
import { RegisterOptions } from "../../../components/register-options";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { withoutIgnored } from "../logic";
import { OptionSwitch } from "../options-popover";
import { DuplicateList } from "./list";
import {
  apartEntriesOf,
  DUPLICATE_KINDS,
  DUPLICATES_REGISTER,
  duplicateFields,
  entriesOf,
  searchEntries,
} from "./logic";
import type { NameOfEntry } from "./logic";
import { useDuplicates } from "./use-duplicates";
import { nameOfRecord } from "./words";

interface DuplicateListOptions {
  /** What the checks found of persons and families entered twice. */
  issues: readonly SanityIssue[];
  pending: boolean;
  ignored: ReadonlySet<string>;
  onToggleIgnored: (issueId: string) => void;
}

/** One half of a page: how much there is, its toolbar and what it shows. */
export interface PagePart {
  /** `null` until it is known. */
  count: number | null;
  subtitle: string;
  toolbar: ReactNode;
  body: ReactNode;
}

/** The duplicates of "Prüfung", of persons and of everything else. */
export const useDuplicateList = ({
  issues,
  pending: checking,
  ignored,
  onToggleIgnored,
}: DuplicateListOptions): PagePart => {
  const { t } = useTranslation("duplicates");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const { duplicates, pending: searching } = useDuplicates(snapshot);
  const { query } = useRegisterFilter(DUPLICATES_REGISTER);
  const searched = useDeferredValue(query);
  const [showApart, setShowApart] = useState(false);
  const nameOf = useMemo<NameOfEntry>(
    () => (kind, id) =>
      kind === "person" || kind === "family"
        ? labels.person(id)
        : nameOfRecord(snapshot, kind, id),
    [labels, snapshot]
  );
  const open = useMemo(
    () => entriesOf(duplicates, withoutIgnored(issues, ignored, false), nameOf),
    [duplicates, issues, ignored, nameOf]
  );
  const apart = useMemo(
    () => [
      ...entriesOf(
        { finds: [], inside: [] },
        issues.filter((issue) => ignored.has(issue.id)),
        nameOf
      ),
      ...apartEntriesOf(snapshot, nameOf),
    ],
    [issues, ignored, snapshot, nameOf]
  );
  const listed = useMemo(
    () => (showApart ? [...open, ...apart] : open),
    [showApart, open, apart]
  );
  const found = useMemo(
    () => searchEntries(listed, searched),
    [listed, searched]
  );
  const fields = useMemo(
    () => duplicateFields(t("kind"), (kind) => t(`kinds.${kind}`)),
    [t]
  );
  const presets = useMemo(
    () => [
      { filters: [], id: "all", label: t("kinds.all") },
      ...DUPLICATE_KINDS.map((kind) => ({
        filters: valueIs("kind", kind),
        id: kind,
        label: t(`kinds.${kind}`),
      })),
    ],
    [t]
  );
  const { context, glideKey, reset, visible } = useFilteredRows(
    DUPLICATES_REGISTER,
    fields,
    found
  );
  const pending = checking || searching;
  const toolbar = (
    <>
      <PresetBar context={context} presets={presets} />
      <SearchField
        label={t("search")}
        onChange={(next) => {
          updateRegisterFilter(DUPLICATES_REGISTER, { query: next });
        }}
        value={query}
      />
      {apart.length > 0 ? (
        <RegisterOptions
          label={t("common:actions.options")}
          title={t("common:actions.options")}
        >
          <OptionSwitch
            checked={showApart}
            label={t("apart.show", { count: apart.length })}
            onChange={setShowApart}
          />
        </RegisterOptions>
      ) : null}
    </>
  );
  let body: ReactNode = (
    <DuplicateList
      entries={visible}
      glideKey={[glideKey, showApart]}
      ignored={ignored}
      onToggleIgnored={onToggleIgnored}
      query={searched}
    />
  );
  if (pending && listed.length === 0) {
    body = (
      <output className="text-muted-foreground block px-4 py-12 text-center">
        {t("sanity:running")}
      </output>
    );
  } else if (listed.length === 0) {
    body = (
      <Empty>
        <EmptyHeader>
          <EmptyMedia>
            <CircleCheckIcon />
          </EmptyMedia>
          <EmptyTitle>{t("empty.title")}</EmptyTitle>
          <EmptyDescription>{t("empty.description")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  } else if (visible.length === 0) {
    body = (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>{t("noMatch")}</EmptyTitle>
        </EmptyHeader>
        <EmptyContent>
          <Button onClick={reset}>
            <FilterXIcon aria-hidden="true" />
            {t("sanity:noMatch.reset")}
          </Button>
        </EmptyContent>
      </Empty>
    );
  }
  return {
    body,
    count: pending ? null : open.length,
    subtitle: pending
      ? t("sanity:running")
      : t("subtitle", { count: open.length }),
    toolbar,
  };
};
