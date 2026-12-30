import { Button } from "@ui-sdk/react/button";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import { fileFactsOf } from "@urahn/core";
import { useDeferredValue, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { SearchField } from "../../components/data-table/toolbar";
import { SearchHighlight } from "../../components/highlight";
import { Option } from "../../components/option";
import { Page } from "../../components/page";
import { useLocale, useTranslation } from "../../i18n";
import type { Locale } from "../../i18n";
import { formatDay } from "../../lib/format-day";
import { run } from "../../lib/run";
import { projectName, useApp, useStoredSnapshot } from "../../state/app";
import {
  endMerge,
  finishMerge,
  NO_ANSWERS,
  setCiteFile,
  sharedBase,
} from "../../state/merging";
import type { Merging, MergeTexts, SharedBase } from "../../state/merging";
import { navigate } from "../../state/router";
import { Branches, useFolding } from "./branches";
import { useDifferingWords } from "./conflict-words";
import { Differing } from "./differing";
import { Known } from "./known";
import { mergeModelOf, readingOf } from "./model";
import type { MergeModel } from "./model";
import { Lead } from "./parts";
import { DeletedInFile, Unchanged } from "./person-lists";
import { Questions } from "./questions";
import { useMergeSearch } from "./search";

const leave = (): void => {
  endMerge();
  navigate({ view: "overview" });
};

/** Today on the user's calendar: the day of the import. */
const todayIn = (locale: Locale): string => formatDay(Date.now(), locale);

/** The words of the source that stands for the file, and of the notes. */
const useMergeTexts = ({ file, incoming }: Merging): MergeTexts => {
  const { t } = useTranslation("transfer");
  const locale = useLocale();
  const { note } = useDifferingWords();
  return useMemo(() => {
    const { program, written } = fileFactsOf(incoming.reading);
    const lines = [
      program ? t("merge.fileSource.program", { program }) : "",
      written ? t("merge.fileSource.written", { date: written }) : "",
      t("merge.fileSource.merged", { date: todayIn(locale) }),
    ].filter(Boolean);
    return {
      conflictWords: note,
      fileSource: { text: lines.join(" "), title: file.name },
    };
  }, [file, incoming, note, t, locale]);
};

interface TabContent {
  value: string;
  label: string;
  count: number;
  /** There is something in it, found by the search or not. */
  isThere: boolean;
  content: ReactNode;
}

/** What the import does, in a sentence, and what else there is to say. */
const Summary = ({
  model,
  shared,
}: {
  model: MergeModel;
  shared: SharedBase | null;
}) => {
  const { t } = useTranslation("transfer");
  const locale = useLocale();
  const { changedIds, newCount } = model;
  const openCount = model.questions.filter(({ isOpen }) => isOpen).length;
  const { conflicts, recordsChanged, removals } = model.plan;
  const { families, persons } = removals;

  const news = [
    newCount > 0 ? t("merge.summary.new", { count: newCount }) : "",
    changedIds.length > 0
      ? t("merge.summary.changed", { count: changedIds.length })
      : "",
    persons.length > 0
      ? t("merge.summary.deleted", { count: persons.length })
      : "",
  ].filter(Boolean);
  const toDecide = [
    openCount > 0 ? t("merge.summary.open", { count: openCount }) : "",
    conflicts.length > 0
      ? t("merge.summary.differs", { count: conflicts.length })
      : "",
  ].filter(Boolean);
  const nothing = model.hasOtherNews
    ? t("merge.summary.nothingOnPersons")
    : t("merge.summary.nothing");
  const summary = [
    ...(news.length + toDecide.length > 0 ? news : [nothing]),
    ...toDecide,
  ].join(" ");
  const further = [
    shared
      ? t("merge.summary.base", { date: formatDay(shared.base.at, locale) })
      : "",
    model.sourcesAdded > 0
      ? t("merge.summary.sources", { count: model.sourcesAdded })
      : "",
    recordsChanged.size > 0
      ? t("merge.summary.records", { count: recordsChanged.size })
      : "",
    families.length > 0
      ? t("merge.summary.familiesRemoved", { count: families.length })
      : "",
    model.stayDeleted > 0
      ? t("merge.summary.stayDeleted", { count: model.stayDeleted })
      : "",
    // Said over the unchanged persons, where there are any.
    model.same.length === 0 && model.onlyHere > 0
      ? t("merge.same.onlyHere", { count: model.onlyHere })
      : "",
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-1">
      <output className="m-0 block text-lg font-medium text-pretty">
        {summary}
      </output>
      {further.length > 0 ? (
        <p className="text-muted-foreground m-0 text-sm text-pretty">
          {further.join(" ")}
        </p>
      ) : null}
    </div>
  );
};

/** What a file brings, before anything is stored (D-106, D-140). */
export const MergePage = ({ merging }: { merging: Merging }) => {
  const { t } = useTranslation("transfer");
  const locale = useLocale();
  const here = useStoredSnapshot();
  const project = useApp(projectName);
  const texts = useMergeTexts(merging);
  const { answers, bases, citeFile, file, incoming } = merging;
  // The stands as read with the file: the snapshot here may not have the
  // one the last export kept, which leaves no change to refresh it.
  const shared = useMemo(
    () => sharedBase(here, incoming, bases),
    [here, incoming, bases]
  );
  const first = useMemo(
    () => readingOf(here, incoming, NO_ANSWERS, shared),
    [here, incoming, shared]
  );
  // In a large tree an answer takes a moment to work out: it shows first.
  const settled = useDeferredValue(answers);
  const { apart, same: chosen } = settled;
  // Only these answers say who is who; the others leave the pairs alone.
  const now = useMemo(
    () =>
      apart.size + chosen.size === 0
        ? first
        : readingOf(here, incoming, { apart, same: chosen }, shared),
    [here, incoming, apart, chosen, shared, first]
  );
  const model = useMemo(
    () =>
      mergeModelOf(
        here,
        { answers: settled, citeFile, incoming },
        shared,
        { first, now },
        texts
      ),
    [here, settled, citeFile, incoming, shared, first, now, texts]
  );
  const { changedIds, newCount } = model;
  const theirs = incoming.snapshot;
  const folding = useFolding(model.branches.length === 1);
  const [query, setQuery] = useState("");
  const searched = useDeferredValue(query);
  const found = useMergeSearch(model, searched, here, theirs);
  const { assigned, branches, deletedIds, differing, known, questions, same } =
    found ?? model;
  const open = model.questions.filter((question) => question.isOpen);
  /** The persons of a list: all it is about, or those a search leaves. */
  const countOf = (all: number, listed: readonly unknown[]): number =>
    found ? listed.length : all;
  const tabs: TabContent[] = [
    {
      content: (
        <Questions
          answers={answers}
          here={here}
          incoming={theirs}
          questions={questions}
        />
      ),
      count: countOf(open.length, questions),
      isThere: model.questions.length > 0,
      label: t("merge.tabs.ask"),
      value: "ask",
    },
    {
      content: (
        <Differing
          answers={answers}
          differing={differing}
          here={here}
          incoming={theirs}
        />
      ),
      count: countOf(model.differing.length, differing),
      isThere: model.differing.length > 0,
      label: t("merge.tabs.differs"),
      value: "differs",
    },
    {
      content: (
        <Branches
          answers={answers}
          assigned={assigned}
          branches={branches}
          folding={folding}
          here={here}
          incoming={theirs}
          isSearched={found !== null}
          pairedIds={model.pairs.map(({ hereId }) => hereId)}
        />
      ),
      count: countOf(newCount, [
        ...assigned,
        ...branches.flatMap(({ ids }) => ids),
      ]),
      isThere: model.branches.length + model.assigned.length > 0,
      label: t("merge.tabs.new"),
      value: "new",
    },
    {
      content: (
        <Known answers={answers} here={here} incoming={theirs} known={known} />
      ),
      count: countOf(changedIds.length, known),
      isThere: model.known.length > 0,
      label: t("merge.tabs.changed"),
      value: "changed",
    },
    {
      content: <DeletedInFile answers={answers} here={here} ids={deletedIds} />,
      count: countOf(
        deletedIds.filter((id) => !answers.keep.has(id)).length,
        deletedIds
      ),
      isThere: model.deletedIds.length > 0,
      label: t("merge.tabs.deleted"),
      value: "deleted",
    },
    {
      content: (
        <Unchanged
          answers={answers}
          here={here}
          onlyHere={model.onlyHere}
          same={same}
        />
      ),
      count: countOf(model.sameCount, same),
      isThere: model.same.length > 0,
      label: t("merge.tabs.same"),
      value: "same",
    },
  ].filter(({ isThere }) => isThere);
  // Opened where there is something to see, and then left to the user.
  const [tab, setTab] = useState(
    () => tabs.find(({ count }) => count > 0)?.value ?? "new"
  );
  // A tab goes with its last entry, and a search leads to where it finds
  // somebody; the first tab with something takes its place.
  const shown =
    tabs.find(({ count, value }) => value === tab && !(found && count === 0)) ??
    tabs.find(({ count }) => count > 0) ??
    tabs[0];
  const isNobodyFound = found !== null && shown?.count === 0;

  const save = async () => {
    // The button shows by itself that this is still going on.
    await run(async () => {
      await finishMerge({
        changedIds,
        texts,
        open: open.flatMap(({ hereIds: [hereId], xref }) =>
          hereId ? [{ hereId, xref }] : []
        ),
      });
    });
  };

  return (
    <Page
      actions={
        <>
          <Button data-variant="ghost" onClick={leave}>
            {t("common:actions.cancel")}
          </Button>
          <Button
            data-variant="solid"
            // The answers given last are worked out before they are taken.
            disabled={settled !== answers}
            onClick={save}
          >
            {t("merge.action")}
          </Button>
        </>
      }
      stack
      subtitle={t("merge.into", { project })}
      title={t("merge.title", { name: file.name })}
      variant="flush"
    >
      <div className="mx-auto flex h-full max-w-4xl flex-col gap-3 px-4 pt-4 pb-[env(safe-area-inset-bottom)] md:pt-6">
        <Summary model={model} shared={shared} />
        <div className="text-sm">
          <Option
            checked={citeFile}
            hint={t("merge.citeFileHint", { name: file.name })}
            onChange={setCiteFile}
          >
            {t("merge.citeFile")}
          </Option>
        </div>
        {shown ? (
          <Tabs
            className="flex min-h-0 flex-1 flex-col"
            onValueChange={(next: string | null) => {
              if (next) {
                setTab(next);
              }
            }}
            value={shown.value}
          >
            <div className="flex shrink-0 flex-wrap-reverse items-center gap-x-4 gap-y-2">
              <TabsList
                aria-label={t("merge.tabs.label")}
                className="min-w-0 flex-auto overflow-x-auto"
                data-ring="inset"
              >
                {tabs.map(({ count, label, value }) => (
                  <TabsTab
                    className="shrink-0 whitespace-nowrap"
                    disabled={found !== null && count === 0}
                    key={value}
                    value={value}
                  >
                    {label}{" "}
                    <span className="text-muted-foreground tabular-nums">
                      {count.toLocaleString(locale)}
                    </span>
                  </TabsTab>
                ))}
              </TabsList>
              <SearchField
                className="w-full md:w-60"
                label={t("merge.search")}
                onChange={setQuery}
                value={query}
              />
            </div>
            <TabsPanel
              className="min-h-0 flex-1 data-[hidden]:hidden"
              key={shown.value}
              value={shown.value}
            >
              <SearchHighlight query={found ? searched : ""}>
                {/* A search starts at the top of its list. */}
                <div className="flex h-full flex-col" key={searched}>
                  {isNobodyFound ? (
                    <Lead>
                      {t("common:personPicker.noMatch", {
                        query: searched.trim(),
                      })}
                    </Lead>
                  ) : (
                    shown.content
                  )}
                </div>
              </SearchHighlight>
            </TabsPanel>
          </Tabs>
        ) : null}
      </div>
    </Page>
  );
};
