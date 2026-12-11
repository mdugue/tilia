import { Button } from "@ui-sdk/react/button";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import {
  displayName,
  fileFactsOf,
  formatName,
  pairPersons,
  planMerge,
  recordKey,
} from "@urahn/core";
import type {
  AddedToPerson,
  FileSourceInput,
  IncomingTree,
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
import { formatDay } from "../../lib/format-day";
import { eventTitle, whenAndWhere } from "../../lib/labels";
import { run } from "../../lib/run";
import { useStoredSnapshot } from "../../state/app";
import {
  endMerge,
  finishMerge,
  pairsLeft,
  setApart,
  setCiteFile,
  setKeep,
  sharedBase,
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

/** Names and events of a tree, in words. */
const itemsIn = (
  items: AddedToPerson | undefined,
  snapshot: TreeSnapshot,
  locale: Locale,
  translate: (key: string) => string
): string[] => {
  if (!items) {
    return [];
  }
  const names = items.names.flatMap((id) => {
    const name = snapshot.names.get(id);
    return name ? [formatName(name, "full")] : [];
  });
  const events = items.events.flatMap((id) => {
    const event = snapshot.events.get(id);
    if (!event) {
      return [];
    }
    const when = whenAndWhere(snapshot, event, locale);
    return [[eventTitle(event, translate), when].filter(Boolean).join(" ")];
  });
  return [...names, ...events];
};

/** Today on the user's calendar: the day of the merge. */
const todayIn = (locale: Locale): string => formatDay(Date.now(), locale);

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
    const lines = [
      facts.program
        ? t("merge.fileSource.program", { program: facts.program })
        : "",
      facts.written
        ? t("merge.fileSource.written", { date: facts.written })
        : "",
      t("merge.fileSource.merged", {
        date: todayIn(locale),
      }),
    ].filter(Boolean);
    return { text: lines.join(" "), title: merging.file.name };
  }, [merging, t, locale]);
};

/**
 * A pair as the page shows it: what it gains and loses, whether it is
 * apart, and whether the file changed it alone and the change is taken.
 */
interface ShownPair {
  pair: PersonPair;
  additions: string[];
  removals: string[];
  apart: boolean;
  /** Changed only in the file (D-107); null without a base that says so. */
  changed: { taken: boolean } | null;
}

interface PairRowProps extends ShownPair {
  incoming: IncomingTree;
}

/** A person of the file next to the person here they were found to be. */
const PairRow = ({
  pair,
  incoming,
  additions,
  removals,
  apart,
  changed,
}: PairRowProps) => {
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
          {changed?.taken && !apart
            ? `${t(`merge.basis.${pair.basis}`)} · ${t("merge.changedInFile")}`
            : t(`merge.basis.${pair.basis}`)}
        </span>
        {additions.length > 0 && !apart ? (
          <span className="text-sm text-pretty">
            {t("merge.added", { items: additions.join(", ") })}
          </span>
        ) : null}
        {removals.length > 0 && !apart ? (
          <span className="text-sm text-pretty">
            {t("merge.removed", { items: removals.join(", ") })}
          </span>
        ) : null}
      </div>
      {changed && !apart ? (
        <Button
          aria-pressed={!changed.taken}
          data-variant="ghost"
          onClick={() => {
            setKeep(pair.hereId, changed.taken);
          }}
        >
          {changed.taken ? t("merge.keepHere") : t("merge.takeChange")}
        </Button>
      ) : null}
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
            shown.apart
              ? PAIR_ROW_HEIGHT
              : PAIR_ROW_HEIGHT +
                ADDITIONS_HEIGHT *
                  (Number(shown.additions.length > 0) +
                    Number(shown.removals.length > 0))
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

interface DeletedInFileProps {
  ids: readonly string[];
  keep: ReadonlySet<string>;
}

/** Persons here the file deleted, each kept or removed by the user. */
const DeletedInFile = ({ ids, keep }: DeletedInFileProps) => {
  const { t } = useTranslation("transfer");
  return (
    <Section title={t("merge.deletedInFile", { count: ids.length })}>
      <p className="text-muted-foreground m-0 text-sm text-pretty">
        {t("merge.deletedInFileHint")}
      </p>
      <ul className="m-0 flex list-none flex-col p-0">
        {ids.map((id) => {
          const kept = keep.has(id);
          return (
            <li
              className="border-border flex items-center gap-3 border-b py-2"
              key={id}
            >
              <span className={`min-w-0 flex-1 ${kept ? "" : "line-through"}`}>
                <PersonChip personId={id} />
              </span>
              <Button
                aria-pressed={kept}
                data-variant="ghost"
                onClick={() => {
                  setKeep(id, !kept);
                }}
              >
                {kept ? t("merge.removePerson") : t("merge.keepPerson")}
              </Button>
            </li>
          );
        })}
      </ul>
    </Section>
  );
};

const MergePage = ({ merging }: { merging: Merging }) => {
  const { t } = useTranslation("transfer");
  const { t: translate } = useTranslation();
  const locale = useLocale();
  const here = useStoredSnapshot();
  const fileSource = useFileSource(merging);
  const { incoming, keep } = merging;
  // The stands as read with the file: the snapshot here may not have the
  // one the last export kept, which leaves no change to refresh it.
  const shared = useMemo(
    () => sharedBase(here, incoming, merging.bases),
    [here, incoming, merging.bases]
  );
  const comparison = shared?.comparison ?? null;
  // Pairs found as the file came, to show the ones set apart, and pairs
  // as the user left them, which the merge takes.
  const proposed = useMemo(
    () => pairPersons(here, incoming.snapshot),
    [here, incoming]
  );
  const pairs = useMemo(
    () => pairsLeft(here, incoming.snapshot, merging.apart, comparison),
    [here, incoming, merging.apart, comparison]
  );
  const plan = useMemo(
    () =>
      planMerge(here, incoming, {
        base: comparison,
        fileSource: merging.citeFile ? fileSource : null,
        keep,
        pairs,
      }),
    [here, incoming, pairs, merging.citeFile, fileSource, comparison, keep]
  );
  const view = useMemo(() => {
    const kept = new Set(pairs.map((pair) => pair.incomingId));
    const changedInFile = (hereId: string): ShownPair["changed"] => {
      const person = here.persons.get(hereId);
      return person && comparison?.theirs.has(recordKey("person", person))
        ? { taken: !keep.has(hereId) }
        : null;
    };
    const shown = [
      ...pairs.map((pair): ShownPair => ({
        additions: itemsIn(
          plan.addedTo.get(pair.hereId),
          incoming.snapshot,
          locale,
          translate
        ),
        apart: false,
        changed: changedInFile(pair.hereId),
        pair,
        removals: itemsIn(
          plan.removedFrom.get(pair.hereId),
          here,
          locale,
          translate
        ),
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
        .map((pair): ShownPair => ({
          additions: [],
          apart: true,
          changed: null,
          pair,
          removals: [],
        })),
    ];
    const paired = new Set(pairs.map((pair) => pair.hereId));
    const deletedInFile = (comparison?.deletedInFile.persons ?? []).filter(
      (id) => !paired.has(id)
    );
    const sure = shown.filter(({ pair }) => isSure(pair));
    const sourcesAdded = plan.rows.sources.length - (plan.fileSourceId ? 1 : 0);
    return {
      deletedInFile,
      familiesRemoved: plan.removals.families.length,
      likely: shown.filter(({ pair }) => !isSure(pair)),
      newIds: plan.rows.persons.map((person) => person.id),
      onlyHere: here.persons.size - pairs.length - deletedInFile.length,
      sourcesAdded,
      sourcesKnown: incoming.reading.rows.sources.length - sourcesAdded,
      stayDeleted: [...(comparison?.stayDeleted ?? [])].filter((key) =>
        key.startsWith("person:")
      ).length,
      sure,
      sureWithNew: sure.filter(
        ({ additions, removals, changed }) =>
          additions.length > 0 || removals.length > 0 || changed !== null
      ),
    };
  }, [
    proposed,
    pairs,
    plan,
    incoming,
    here,
    merging.apart,
    locale,
    translate,
    comparison,
    keep,
  ]);
  const {
    deletedInFile,
    familiesRemoved,
    likely,
    newIds,
    onlyHere,
    sourcesAdded,
    sourcesKnown,
    stayDeleted,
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
        {shared ? (
          <p className="m-0 text-sm text-pretty">
            {t("merge.base", {
              date: formatDay(shared.base.at, locale),
            })}
          </p>
        ) : null}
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
        {deletedInFile.length > 0 ? (
          <DeletedInFile ids={deletedInFile} keep={keep} />
        ) : null}
        <div className="flex flex-col gap-2 text-sm">
          {stayDeleted > 0 ? (
            <p className="m-0">
              {t("merge.stayDeleted", { count: stayDeleted })}
            </p>
          ) : null}
          {familiesRemoved > 0 ? (
            <p className="m-0">
              {t("merge.familiesRemoved", { count: familiesRemoved })}
            </p>
          ) : null}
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
