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
import { useEffect, useMemo, useState } from "react";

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
  pairsLeft,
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
/** A pair's row, and the line of what it gains. */
const PAIR_ROW_HEIGHT = 64;
const ADDITIONS_HEIGHT = 20;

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

/** Today on the user's calendar, as a date value: the day of the merge. */
const two = (value: number): string => String(value).padStart(2, "0");

const todayValue = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
};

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

/** A pair as the page shows it: what it gains, and whether it is apart. */
interface ShownPair {
  pair: PersonPair;
  additions: string[];
  apart: boolean;
}

interface PairRowProps extends ShownPair {
  incoming: IncomingTree;
}

/** A person of the file next to the person here they were found to be. */
const PairRow = ({ pair, incoming, additions, apart }: PairRowProps) => {
  const { t } = useTranslation("transfer");
  const locale = useLocale();
  const theirs = incoming.snapshot;
  const xref = theirs.persons.get(pair.incomingId)?.gedcomXref;
  return (
    <div className="border-border flex flex-wrap items-center gap-x-3 gap-y-1 border-b py-2">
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
    </div>
  );
};

interface PairListProps {
  pairs: readonly ShownPair[];
  incoming: IncomingTree;
  label: string;
}

/** Pairs as a list; a long one is drawn as far as it is seen. */
const PairList = ({ pairs, incoming, label }: PairListProps) => {
  const row = (shown: ShownPair) => <PairRow {...shown} incoming={incoming} />;
  if (pairs.length > LONG_LIST) {
    return (
      <div className="h-96">
        <VirtualList
          findText={(shown: ShownPair) =>
            displayName(incoming.snapshot, shown.pair.incomingId)
          }
          itemHeight={(shown: ShownPair) =>
            shown.additions.length > 0 && !shown.apart
              ? PAIR_ROW_HEIGHT + ADDITIONS_HEIGHT
              : PAIR_ROW_HEIGHT
          }
          itemKey={(shown: ShownPair) => shown.pair.incomingId}
          items={pairs}
          label={label}
          renderItem={row}
        />
      </div>
    );
  }
  return (
    <ul className="m-0 list-none p-0">
      {pairs.map((shown) => (
        <li key={shown.pair.incomingId}>{row(shown)}</li>
      ))}
    </ul>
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
  // Pairs found as the file came, to show the ones set apart, and pairs
  // as the user left them, which the merge takes.
  const proposed = useMemo(
    () => pairPersons(here, incoming.snapshot),
    [here, incoming]
  );
  const pairs = useMemo(
    () => pairsLeft(here, incoming.snapshot, merging.apart),
    [here, incoming, merging.apart]
  );
  const plan = useMemo(
    () =>
      planMerge(here, incoming, {
        fileSource: merging.citeFile ? fileSource : null,
        pairs,
      }),
    [here, incoming, pairs, merging.citeFile, fileSource]
  );
  const view = useMemo(() => {
    const kept = new Set(pairs.map((pair) => pair.incomingId));
    const shown = [
      ...pairs.map((pair): ShownPair => ({
        additions: additionsOf(
          plan,
          incoming.snapshot,
          pair.hereId,
          locale,
          translate
        ),
        apart: false,
        pair,
      })),
      ...proposed
        .filter((pair) => {
          const xref = incoming.snapshot.persons.get(
            pair.incomingId
          )?.gedcomXref;
          return (
            !kept.has(pair.incomingId) &&
            Boolean(xref && merging.apart.has(xref))
          );
        })
        .map((pair): ShownPair => ({ additions: [], apart: true, pair })),
    ];
    const sure = shown.filter(({ pair }) => isSure(pair));
    const sourcesAdded = plan.rows.sources.length - (plan.fileSourceId ? 1 : 0);
    return {
      likely: shown.filter(({ pair }) => !isSure(pair)),
      newIds: plan.rows.persons.map((person) => person.id),
      onlyHere: here.persons.size - pairs.length,
      sourcesAdded,
      sourcesKnown: incoming.reading.rows.sources.length - sourcesAdded,
      sure,
      sureWithNew: sure.filter(({ additions }) => additions.length > 0),
    };
  }, [proposed, pairs, plan, incoming, here, merging.apart, locale, translate]);
  const {
    likely,
    newIds,
    onlyHere,
    sourcesAdded,
    sourcesKnown,
    sure,
    sureWithNew,
  } = view;

  const [working, setWorking] = useState(false);
  const merge = async () => {
    setWorking(true);
    // `run` shows a failure itself, so the button comes back either way.
    await run(
      async () => {
        await finishMerge(fileSource);
        navigate({ view: "overview" });
      },
      { success: t("merge.done", { name: merging.file.name }) }
    );
    setWorking(false);
  };

  return (
    <Page
      actions={
        <>
          <Button data-variant="ghost" onClick={leave}>
            {translate("common:actions.cancel")}
          </Button>
          <Button data-variant="solid" disabled={working} onClick={merge}>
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
            <PairList
              incoming={incoming}
              label={t("merge.likely", { count: likely.length })}
              pairs={likely}
            />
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
              <PairList
                incoming={incoming}
                label={t("merge.knownWithNew", { count: sureWithNew.length })}
                pairs={sureWithNew}
              />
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
