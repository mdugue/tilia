import { Button } from "@ui-sdk/react/button";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import {
  displayName,
  fileFactsOf,
  formatName,
  pairPersons,
  planMerge,
} from "@urahn/core";
import type {
  FileSourceInput,
  IncomingTree,
  MergePlan,
  PersonPair,
  TreeSnapshot,
} from "@urahn/core";
import { useEffect, useMemo } from "react";

import { VirtualList } from "../../components/data-table/virtual-list";
import { Page, Section } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { PersonTextView } from "../../components/person-text";
import { useLocale, useTranslation } from "../../i18n";
import type { Locale } from "../../i18n";
import { lifespanOf } from "../../lib/event-year";
import { eventTitle, formatDateValue, whenAndWhere } from "../../lib/labels";
import { run } from "../../lib/run";
import { useStoredSnapshot } from "../../state/app";
import {
  endMerge,
  finishMerge,
  mergeOptions,
  setApart,
  setCiteFile,
  useMerging,
} from "../../state/merging";
import type { Merging } from "../../state/merging";
import { usePreviewFeature } from "../../state/preview-features";
import { navigate } from "../../state/router";

/** Above this many new persons the list is drawn as far as it is seen. */
const LONG_LIST = 200;
const ROW_HEIGHT = 44;

const isSure = (pair: PersonPair): boolean =>
  pair.basis === "identity" || pair.basis === "reference";

/** What the file adds to a person here, in words. */
const additionsOf = (
  plan: MergePlan,
  incoming: TreeSnapshot,
  hereId: string,
  locale: Locale,
  translate: (key: string) => string
): string[] => {
  const added = plan.addedTo.get(hereId);
  if (!added) {
    return [];
  }
  const names = added.names.flatMap((id) => {
    const name = incoming.names.get(id);
    return name ? [formatName(name, "full")] : [];
  });
  const events = added.events.flatMap((id) => {
    const event = incoming.events.get(id);
    if (!event) {
      return [];
    }
    const when = whenAndWhere(incoming, event, locale);
    return [[eventTitle(event, translate), when].filter(Boolean).join(" ")];
  });
  return [...names, ...events];
};

/** Today as a date value, for the day the file was merged. */
const todayValue = (): string => new Date().toISOString().slice(0, 10);

const leave = (): void => {
  endMerge();
  navigate({ view: "overview" });
};

/** The words of the source that stands for the file. */
const useFileSource = (merging: Merging): FileSourceInput => {
  const { t } = useTranslation("transfer");
  const locale = useLocale();
  return useMemo(() => {
    const facts = fileFactsOf(merging.incoming.reading);
    const today = todayValue();
    const lines = [
      facts.program
        ? t("merge.fileSource.program", { program: facts.program })
        : "",
      facts.written
        ? t("merge.fileSource.written", { date: facts.written })
        : "",
      t("merge.fileSource.merged", {
        date: formatDateValue(today, locale),
      }),
    ].filter(Boolean);
    return { text: lines.join(" "), title: merging.file.name };
  }, [merging, t, locale]);
};

interface PairRowProps {
  pair: PersonPair;
  incoming: IncomingTree;
  additions: string[];
  apart: boolean;
}

/** A person of the file next to the person here they were found to be. */
const PairRow = ({ pair, incoming, additions, apart }: PairRowProps) => {
  const { t } = useTranslation("transfer");
  const locale = useLocale();
  const theirs = incoming.snapshot;
  const xref = theirs.persons.get(pair.incomingId)?.gedcomXref;
  return (
    <li className="border-border flex flex-wrap items-center gap-x-3 gap-y-1 border-b py-2 last:border-b-0">
      <div
        className={`flex min-w-0 flex-1 flex-col ${apart ? "opacity-60" : ""}`}
      >
        <span className="flex min-w-0 flex-wrap items-center gap-x-2">
          <PersonTextView
            facts={lifespanOf(theirs, pair.incomingId, locale)}
            name={displayName(theirs, pair.incomingId)}
            sex={theirs.persons.get(pair.incomingId)?.sex}
          />
          <span className="text-muted-foreground text-sm">
            {t("merge.sameAs")}
          </span>
          <PersonChip personId={pair.hereId} />
        </span>
        <span className="text-muted-foreground text-xs">
          {t(`merge.basis.${pair.basis}`)}
        </span>
        {additions.length > 0 && !apart ? (
          <span className="text-sm text-pretty">
            {t("merge.added", { items: additions.join(", ") })}
          </span>
        ) : null}
      </div>
      {xref ? (
        <Button
          aria-pressed={apart}
          data-variant="ghost"
          onClick={() => {
            setApart(xref, !apart);
          }}
        >
          {apart ? t("merge.same") : t("merge.apart")}
        </Button>
      ) : null}
    </li>
  );
};

interface NewPersonsProps {
  incoming: TreeSnapshot;
  ids: readonly string[];
}

const NewPersons = ({ incoming, ids }: NewPersonsProps) => {
  const { t } = useTranslation("transfer");
  const locale = useLocale();
  const row = (id: string) => (
    <PersonTextView
      className="py-2"
      facts={lifespanOf(incoming, id, locale)}
      name={displayName(incoming, id)}
      sex={incoming.persons.get(id)?.sex}
    />
  );
  if (ids.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">{t("merge.newNone")}</p>
    );
  }
  if (ids.length > LONG_LIST) {
    return (
      <div className="h-96">
        <VirtualList
          findText={(id: string) => displayName(incoming, id)}
          itemHeight={ROW_HEIGHT}
          itemKey={(id: string) => id}
          items={[...ids]}
          label={t("merge.new", { count: ids.length })}
          renderItem={row}
        />
      </div>
    );
  }
  return (
    <ul className="m-0 flex list-none flex-col p-0">
      {ids.map((id) => (
        <li key={id}>{row(id)}</li>
      ))}
    </ul>
  );
};

const MergePage = ({ merging }: { merging: Merging }) => {
  const { t } = useTranslation("transfer");
  const { t: translate } = useTranslation();
  const locale = useLocale();
  const here = useStoredSnapshot();
  const fileSource = useFileSource(merging);
  const { incoming } = merging;
  const proposed = useMemo(
    () => pairPersons(here, incoming.snapshot),
    [here, incoming]
  );
  const plan = useMemo(
    () =>
      planMerge(
        here,
        incoming,
        mergeOptions(here, incoming, merging, fileSource)
      ),
    [here, incoming, merging, fileSource]
  );
  const isApart = (pair: PersonPair): boolean => {
    const xref = incoming.snapshot.persons.get(pair.incomingId)?.gedcomXref;
    return Boolean(xref && merging.apart.has(xref));
  };
  const additions = (pair: PersonPair) =>
    additionsOf(plan, incoming.snapshot, pair.hereId, locale, translate);
  const likely = proposed.filter((pair) => !isSure(pair));
  const sure = proposed.filter(isSure);
  const sureWithNew = sure.filter((pair) => additions(pair).length > 0);
  const paired = proposed.filter((pair) => !isApart(pair)).length;
  const onlyHere = here.persons.size - paired;
  const newIds = plan.rows.persons.map((person) => person.id);
  const sourcesAdded = plan.rows.sources.filter(
    (source) => source.title !== fileSource.title || !merging.citeFile
  ).length;
  const sourcesKnown = incoming.reading.rows.sources.length - sourcesAdded;

  const merge = async () => {
    await run(
      async () => {
        await finishMerge(fileSource);
        navigate({ view: "overview" });
      },
      { success: t("merge.done", { name: merging.file.name }) }
    );
  };

  return (
    <Page
      actions={
        <>
          <Button data-variant="ghost" onClick={leave}>
            {translate("common:actions.cancel")}
          </Button>
          <Button data-variant="solid" onClick={merge}>
            {t("merge.action")}
          </Button>
        </>
      }
      stack
      title={t("merge.title", { name: merging.file.name })}
    >
      <div className="flex max-w-3xl flex-col gap-8">
        {likely.length > 0 ? (
          <Section title={t("merge.likely", { count: likely.length })}>
            <p className="text-muted-foreground m-0 text-sm text-pretty">
              {t("merge.likelyHint")}
            </p>
            <ul className="m-0 list-none p-0">
              {likely.map((pair) => (
                <PairRow
                  additions={additions(pair)}
                  apart={isApart(pair)}
                  incoming={incoming}
                  key={pair.incomingId}
                  pair={pair}
                />
              ))}
            </ul>
          </Section>
        ) : null}
        {sure.length > 0 ? (
          <Section
            title={
              sureWithNew.length > 0
                ? t("merge.knownWithNew", { count: sureWithNew.length })
                : t("merge.known", { count: sure.length })
            }
          >
            {sureWithNew.length > 0 ? (
              <ul className="m-0 list-none p-0">
                {sureWithNew.map((pair) => (
                  <PairRow
                    additions={additions(pair)}
                    apart={isApart(pair)}
                    incoming={incoming}
                    key={pair.incomingId}
                    pair={pair}
                  />
                ))}
              </ul>
            ) : (
              <p className="text-muted-foreground m-0 text-sm">
                {t("merge.knownNothing")}
              </p>
            )}
          </Section>
        ) : null}
        <Section title={t("merge.new", { count: newIds.length })}>
          <NewPersons ids={newIds} incoming={incoming.snapshot} />
        </Section>
        <div className="flex flex-col gap-2 text-sm">
          {onlyHere > 0 ? (
            <p className="m-0">{t("merge.onlyHere", { count: onlyHere })}</p>
          ) : null}
          {sourcesKnown > 0 ? (
            <p className="m-0">
              {t("merge.sourcesKnown", { count: sourcesKnown })}
            </p>
          ) : null}
          {sourcesAdded > 0 ? (
            <p className="m-0">
              {t("merge.sourcesAdded", { count: sourcesAdded })}
            </p>
          ) : null}
        </div>
        <div className="flex flex-col gap-1">
          <label className="flex items-center gap-3 text-sm font-medium">
            <Switch
              checked={merging.citeFile}
              onCheckedChange={(next: boolean) => {
                setCiteFile(next);
              }}
            >
              <SwitchThumb />
            </Switch>
            {t("merge.citeFile")}
          </label>
          <p className="text-muted-foreground m-0 text-sm text-pretty">
            {t("merge.citeFileHint", { name: merging.file.name })}
          </p>
        </div>
      </div>
    </Page>
  );
};

/**
 * Merging a file into the open tree (D-106): what the file adds and which
 * of its persons are already here, before anything is stored. Without a
 * file read for it, or with its preview switched off, the page is not
 * there and leads to the overview.
 */
export const MergeView = () => {
  const shown = usePreviewFeature("zusammenfuehren");
  const merging = useMerging((state) => state.merging);
  const open = shown && merging !== null;
  useEffect(() => {
    if (!open) {
      navigate({ view: "overview" }, { replace: true });
    }
  }, [open]);
  return open && merging ? <MergePage merging={merging} /> : null;
};
