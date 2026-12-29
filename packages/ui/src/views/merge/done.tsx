import { Button } from "@ui-sdk/react/button";
import { toast } from "@ui-sdk/react/toast";
import { GitCompareArrowsIcon, Undo2Icon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import { SearchField } from "../../components/data-table/toolbar";
import { VirtualList } from "../../components/data-table/virtual-list";
import { ActionLabel, Page, Section } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { run } from "../../lib/run";
import { useRegisterSearch } from "../../lib/use-register-search";
import { useStoredSnapshot } from "../../state/app";
import { settleOpen, undoImport } from "../../state/merging";
import type { Imported, OpenPair } from "../../state/merging";
import { formatRoute, navigate } from "../../state/router";
import { comparisonOf } from "../sanity/compare";
import { FindCard } from "../sanity/duplicates/find-card";
import { useDuplicates } from "../sanity/duplicates/use-duplicates";
import { openMergeDialog } from "../sanity/merge-dialog";
import { buildNameIndex } from "./search";
import { useMergeWords } from "./words";

/** Above this many persons a list is drawn as far as it is seen. */
const LONG_LIST = 100;
const ROW_HEIGHT = 44;
const PAIR_HEIGHT = 53;

const leave = (): void => {
  navigate({ view: "overview" });
};

/** Two persons the user did not decide about, now both in the tree. */
const OpenPairRow = ({ pair }: { pair: OpenPair }) => {
  const { t } = useTranslation("transfer");
  const locale = useLocale();
  const snapshot = useStoredSnapshot();
  return (
    <div className="border-border flex flex-wrap items-center gap-x-3 gap-y-1 border-b py-2">
      <span className="flex min-w-0 flex-1 basis-80 flex-wrap gap-1">
        <PersonChip personId={pair.hereId} />
        <PersonChip personId={pair.newId} />
      </span>
      <Button
        onClick={() => {
          openMergeDialog({
            ...comparisonOf(
              snapshot,
              pair.hereId,
              pair.newId,
              locale,
              t("common:unnamedPerson")
            ),
            isQuestion: true,
            onDifferent: () => {
              settleOpen(pair.newId);
            },
          });
        }}
      >
        <GitCompareArrowsIcon aria-hidden="true" />
        {t("merge.done.compare")}
      </Button>
    </div>
  );
};

const OpenPairs = ({ pairs }: { pairs: readonly OpenPair[] }) => {
  const { t } = useTranslation("transfer");
  const { person } = useMergeWords();
  const snapshot = useStoredSnapshot();
  const findText = useCallback(
    ({ newId }: OpenPair) => person(snapshot, newId),
    [person, snapshot]
  );
  return pairs.length > LONG_LIST ? (
    <div className="h-96">
      <VirtualList
        findText={findText}
        isMeasured
        itemHeight={PAIR_HEIGHT}
        itemKey={({ newId }: OpenPair) => newId}
        items={pairs}
        label={t("merge.done.open")}
        renderItem={(pair: OpenPair) => <OpenPairRow pair={pair} />}
      />
    </div>
  ) : (
    <ul className="m-0 list-none p-0">
      {pairs.map((pair) => (
        <li key={pair.newId}>
          <OpenPairRow pair={pair} />
        </li>
      ))}
    </ul>
  );
};

const Persons = ({ ids, title }: { ids: readonly string[]; title: string }) => {
  const { person } = useMergeWords();
  const snapshot = useStoredSnapshot();
  const findText = useCallback(
    (id: string) => person(snapshot, id),
    [person, snapshot]
  );
  return ids.length > 0 ? (
    <Section title={title}>
      {ids.length > LONG_LIST ? (
        <div className="h-96">
          <VirtualList
            findText={findText}
            itemHeight={ROW_HEIGHT}
            itemKey={(id: string) => id}
            items={ids}
            label={title}
            renderItem={(id: string) => <PersonChip personId={id} />}
          />
        </div>
      ) : (
        <ul className="m-0 flex list-none flex-wrap gap-1 p-0">
          {ids.map((id) => (
            <li className="max-w-full min-w-0" key={id}>
              <PersonChip className="bg-surface max-w-full" personId={id} />
            </li>
          ))}
        </ul>
      )}
    </Section>
  ) : null;
};

/** So many are shown here; the rest is in the list of all duplicates. */
const KNOWN_SHOWN = 20;

/** New places, sources and archives that the tree probably had already. */
const KnownRecords = ({ newIds }: { newIds: readonly string[] }) => {
  const { t } = useTranslation("duplicates");
  const { duplicates } = useDuplicates(useStoredSnapshot());
  const finds = useMemo(() => {
    const added = new Set(newIds);
    return duplicates.finds.filter(
      ({ ids }) =>
        ids.some((id) => added.has(id)) && ids.some((id) => !added.has(id))
    );
  }, [duplicates, newIds]);
  return finds.length > 0 ? (
    <Section title={t("imported.title")}>
      <p className="text-muted-foreground m-0 text-sm text-pretty">
        {t("imported.lead")}
      </p>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {finds.slice(0, KNOWN_SHOWN).map((find) => (
          <li key={find.ids.join("|")}>
            <FindCard find={find} />
          </li>
        ))}
      </ul>
      <a
        className="self-start text-sm font-medium"
        href={formatRoute({ part: "duplicates", view: "sanity" })}
      >
        {t("imported.all")}
      </a>
    </Section>
  ) : null;
};

/** What an import left behind, with the way back and what is still open. */
export const DonePage = ({ imported }: { imported: Imported }) => {
  const { t } = useTranslation("transfer");
  const snapshot = useStoredSnapshot();
  const { persons } = snapshot;
  const { changedIds, fileName, newIds, recordsChanged, removed } = imported;
  const [query, setQuery] = useState("");
  const found = useRegisterSearch(snapshot, query, buildNameIndex);
  const foundIn = (ids: readonly string[]) =>
    found ? ids.filter((id) => found.finds.has(id)) : ids;
  const listed = { changed: foundIn(changedIds), new: foundIn(newIds) };
  const summary = [
    newIds.length > 0 ? t("merge.done.new", { count: newIds.length }) : "",
    changedIds.length > 0
      ? t("merge.done.changed", { count: changedIds.length })
      : "",
    recordsChanged > 0
      ? t("merge.done.records", { count: recordsChanged })
      : "",
    removed > 0 ? t("merge.done.removed", { count: removed }) : "",
  ].filter(Boolean);
  // A pair one of whom was merged or deleted since has nothing to compare.
  const open = imported.open.filter(
    ({ hereId, newId }) =>
      persons.has(hereId) &&
      persons.has(newId) &&
      foundIn([hereId, newId]).length > 0
  );
  const isNobodyFound =
    found !== null &&
    open.length + listed.new.length + listed.changed.length === 0;
  const undo = async () => {
    await run(async () => {
      if (await undoImport()) {
        toast.success(t("merge.done.undone"));
        leave();
      } else {
        toast(t("merge.done.later"));
      }
    });
  };
  return (
    <Page
      actions={
        <>
          <Button data-variant="ghost" onClick={undo}>
            <Undo2Icon aria-hidden="true" />
            <ActionLabel>{t("merge.done.undo")}</ActionLabel>
          </Button>
          <Button data-variant="solid" onClick={leave}>
            {t("merge.done.close")}
          </Button>
        </>
      }
      stack
      title={t("merge.done.title", { name: fileName })}
    >
      <div className="mx-auto flex max-w-3xl flex-col gap-8">
        <p className="m-0 text-lg font-medium text-pretty">
          {summary.length > 0 ? summary.join(" ") : t("merge.done.nothing")}
        </p>
        {newIds.length + changedIds.length > LONG_LIST ? (
          <SearchField
            className="w-full md:w-60"
            label={t("merge.search")}
            onChange={setQuery}
            value={query}
          />
        ) : null}
        {open.length > 0 ? (
          <Section title={t("merge.done.open")}>
            <p className="text-muted-foreground m-0 text-sm text-pretty">
              {t("merge.done.openLead")}
            </p>
            <OpenPairs pairs={open} />
          </Section>
        ) : null}
        <KnownRecords newIds={imported.newRecordIds} />
        {isNobodyFound ? (
          <p className="text-muted-foreground m-0 text-sm">
            {t("common:personPicker.noMatch", { query: query.trim() })}
          </p>
        ) : null}
        <Persons ids={listed.new} title={t("merge.done.newPersons")} />
        <Persons ids={listed.changed} title={t("merge.done.changedPersons")} />
      </div>
    </Page>
  );
};
