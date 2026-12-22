import { Button } from "@ui-sdk/react/button";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import { fileFactsOf } from "@urahn/core";
import type { FileSourceInput } from "@urahn/core";
import { useDeferredValue, useMemo, useState } from "react";
import type { ReactNode } from "react";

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
  setCiteFile,
  sharedBase,
} from "../../state/merging";
import type { Merging } from "../../state/merging";
import { navigate } from "../../state/router";
import { Branches } from "./branches";
import { Known } from "./known";
import { firstReadingOf, mergeModelOf } from "./model";
import { DeletedInFile, Unchanged } from "./person-lists";
import { Questions } from "./questions";

const leave = (): void => {
  endMerge();
  navigate({ view: "overview" });
};

/** Today on the user's calendar: the day of the import. */
const todayIn = (locale: Locale): string => formatDay(Date.now(), locale);

/** The words of the source that stands for the file. */
const useFileSource = ({ file, incoming }: Merging): FileSourceInput => {
  const { t } = useTranslation("transfer");
  const locale = useLocale();
  return useMemo(() => {
    const { program, written } = fileFactsOf(incoming.reading);
    const lines = [
      program ? t("merge.fileSource.program", { program }) : "",
      written ? t("merge.fileSource.written", { date: written }) : "",
      t("merge.fileSource.merged", { date: todayIn(locale) }),
    ].filter(Boolean);
    return { text: lines.join(" "), title: file.name };
  }, [file, incoming, t, locale]);
};

interface TabContent {
  value: string;
  label: string;
  count: number;
  content: ReactNode;
}

/** What a file brings, before anything is stored (D-106, D-140). */
export const MergePage = ({ merging }: { merging: Merging }) => {
  const { t } = useTranslation("transfer");
  const locale = useLocale();
  const here = useStoredSnapshot();
  const project = useApp(projectName);
  const fileSource = useFileSource(merging);
  const { answers, bases, citeFile, file, incoming } = merging;
  // The stands as read with the file: the snapshot here may not have the
  // one the last export kept, which leaves no change to refresh it.
  const shared = useMemo(
    () => sharedBase(here, incoming, bases),
    [here, incoming, bases]
  );
  const first = useMemo(
    () => firstReadingOf(here, incoming, shared),
    [here, incoming, shared]
  );
  // In a large tree an answer takes a moment to work out: it shows first.
  const settled = useDeferredValue(answers);
  const model = useMemo(
    () =>
      mergeModelOf(
        here,
        { answers: settled, citeFile, incoming },
        shared,
        first,
        fileSource
      ),
    [here, settled, citeFile, incoming, shared, first, fileSource]
  );
  const { branches, changedIds, deletedIds, known, newCount, questions } =
    model;
  const theirs = incoming.snapshot;
  const open = questions.filter((question) => question.isOpen);
  const familiesRemoved = model.plan.removals.families.length;

  const news = [
    newCount > 0 ? t("merge.summary.new", { count: newCount }) : "",
    changedIds.length > 0
      ? t("merge.summary.changed", { count: changedIds.length })
      : "",
    model.removedCount > 0
      ? t("merge.summary.deleted", { count: model.removedCount })
      : "",
  ].filter(Boolean);
  const summary = [
    ...(news.length + open.length > 0 ? news : [t("merge.summary.nothing")]),
    ...(open.length > 0
      ? [t("merge.summary.open", { count: open.length })]
      : []),
  ].join(" ");
  const further = [
    shared
      ? t("merge.summary.base", { date: formatDay(shared.base.at, locale) })
      : "",
    model.sourcesAdded > 0
      ? t("merge.summary.sources", { count: model.sourcesAdded })
      : "",
    familiesRemoved > 0
      ? t("merge.summary.familiesRemoved", { count: familiesRemoved })
      : "",
    model.stayDeleted > 0
      ? t("merge.summary.stayDeleted", { count: model.stayDeleted })
      : "",
  ].filter(Boolean);

  const tabs: TabContent[] = [
    ...(questions.length > 0
      ? [
          {
            content: (
              <Questions
                answers={answers}
                here={here}
                incoming={theirs}
                questions={questions}
              />
            ),
            count: open.length,
            label: t("merge.tabs.ask"),
            value: "ask",
          },
        ]
      : []),
    {
      content: (
        <Branches answers={answers} branches={branches} incoming={theirs} />
      ),
      count: newCount,
      label: t("merge.tabs.new"),
      value: "new",
    },
    {
      content: (
        <Known answers={answers} here={here} incoming={theirs} known={known} />
      ),
      count: changedIds.length,
      label: t("merge.tabs.changed"),
      value: "changed",
    },
    ...(deletedIds.length > 0
      ? [
          {
            content: (
              <DeletedInFile answers={answers} here={here} ids={deletedIds} />
            ),
            count: deletedIds.filter((id) => !answers.keep.has(id)).length,
            label: t("merge.tabs.deleted"),
            value: "deleted",
          },
        ]
      : []),
    {
      content: (
        <Unchanged
          answers={answers}
          here={here}
          onlyHere={model.onlyHere}
          same={model.same}
        />
      ),
      count: model.sameCount,
      label: t("merge.tabs.same"),
      value: "same",
    },
  ];
  // Opened where there is something to see, and then left to the user.
  const [tab, setTab] = useState(
    () => tabs.find(({ count }) => count > 0)?.value ?? "new"
  );
  // A tab goes with its last entry; the first one takes its place.
  const shownTab = tabs.some(({ value }) => value === tab)
    ? tab
    : (tabs[0]?.value ?? "new");

  const save = async () => {
    // The button shows by itself that this is still going on.
    await run(async () => {
      await finishMerge({
        changedIds,
        fileSource,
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
      <div className="mx-auto flex h-full max-w-3xl flex-col gap-4 px-4 pt-6 pb-[env(safe-area-inset-bottom)]">
        <div className="flex flex-col gap-2">
          <output className="m-0 block text-lg font-medium text-pretty">
            {summary}
          </output>
          {further.length > 0 ? (
            <p className="text-muted-foreground m-0 text-sm text-pretty">
              {further.join(" ")}
            </p>
          ) : null}
        </div>
        <div className="text-sm">
          <Option
            checked={citeFile}
            hint={t("merge.citeFileHint", { name: file.name })}
            onChange={setCiteFile}
          >
            {t("merge.citeFile")}
          </Option>
        </div>
        <Tabs
          className="flex min-h-0 flex-1 flex-col"
          onValueChange={(next: string | null) => {
            if (next) {
              setTab(next);
            }
          }}
          value={shownTab}
        >
          <TabsList
            aria-label={t("merge.tabs.label")}
            className="shrink-0 overflow-x-auto"
            data-ring="inset"
          >
            {tabs.map(({ count, label, value }) => (
              <TabsTab
                className="shrink-0 whitespace-nowrap"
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
          {tabs.map(({ content, value }) => (
            <TabsPanel
              className="min-h-0 flex-1 data-[hidden]:hidden"
              key={value}
              value={value}
            >
              {value === shownTab ? (
                <div className="flex h-full flex-col">{content}</div>
              ) : null}
            </TabsPanel>
          ))}
        </Tabs>
      </div>
    </Page>
  );
};
