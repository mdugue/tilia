import { Button } from "@ui-sdk/react/button";
import { birthOf, lineagesOf, META_KEYS, originalMedia } from "@urahn/core";
import type { Lineage } from "@urahn/core";
import {
  FileUpIcon,
  NetworkIcon,
  TreeDeciduousIcon,
  UserPlusIcon,
} from "lucide-react";
import { useMemo } from "react";

import { BackupCard } from "../components/backup-card";
import { Morph, openPerson } from "../components/morph";
import type { MorphAt } from "../components/morph";
import { EmptyState, Page, Section } from "../components/page";
import { PersonAvatar } from "../components/person-avatar";
import { PersonChip } from "../components/person-chip";
import { PersonDates } from "../components/person-text";
import { useLocale, useTranslation } from "../i18n";
import { KeyTip } from "../keys/key-tip";
import { yearOfEvent } from "../lib/event-year";
import { useLabels } from "../lib/labels";
import { run } from "../lib/run";
import { pickAndImport, projectName, useApp, useSnapshot } from "../state/app";
import { liveVisits, useHistory } from "../state/history";
import { formatRoute } from "../state/router";
import type { ViewName } from "../state/router";
import { openNewPerson } from "../state/ui";
import { FirstSteps, ImportOffer, useFirstSteps } from "./first-steps";
import { OnThisDay } from "./on-this-day";
import { showInTree } from "./tree/root";

const RECENT_COUNT = 8;
const VISITED_COUNT = 6;
const HOME_SLOT = "overview-home";
const LINEAGE_SLOT = "overview-lineages";

interface StatProps {
  label: string;
  value: number;
  view: Exclude<ViewName, "person">;
}

const Stat = ({ label, value, view }: StatProps) => {
  const locale = useLocale();
  return (
    <a className="group flex flex-col gap-1 no-underline" href={`#/${view}`}>
      <span className="font-display text-3xl leading-none tabular-nums">
        {value.toLocaleString(locale)}
      </span>
      <span className="text-muted-foreground group-hover:text-foreground text-xs transition-colors">
        {label}
      </span>
    </a>
  );
};

/** The person the project starts from, as the page's one large card. */
const HomePerson = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("shell");
  const labels = useLabels();
  const open = () => {
    openPerson(personId, HOME_SLOT);
  };
  const at: MorphAt = { id: personId, section: "persons", slot: HOME_SLOT };
  return (
    <Morph at={at} part="surface">
      <div className="border-border bg-elevated flex flex-wrap items-center justify-end gap-x-4 gap-y-3 rounded-xl border p-4">
        <button
          className="flex min-w-48 flex-1 items-center gap-4 rounded-lg text-left"
          onClick={open}
          type="button"
        >
          <PersonAvatar
            morph={{ slot: HOME_SLOT }}
            personId={personId}
            size="lg"
          />
          <span className="flex min-w-0 flex-col">
            <Morph at={at} part="near-title">
              <span className="font-display truncate text-2xl leading-tight">
                {labels.person(personId)}
              </span>
            </Morph>
            <PersonDates personId={personId} />
          </span>
        </button>
        <Button
          onClick={() => {
            showInTree(personId, "graph");
          }}
        >
          <NetworkIcon aria-hidden="true" />
          {t("overview.openTree")}
        </Button>
      </div>
    </Morph>
  );
};

/**
 * The named lines of the family: the name leads into the tree of the
 * person the line begins with, the person to their profile.
 */
const Lineages = ({ lineages }: { lineages: readonly Lineage[] }) => {
  const { t } = useTranslation("shell");
  return (
    <ul className="-mx-2 flex flex-col">
      {lineages.map(({ descendants, founderId, name }) => (
        <li
          className="flex flex-wrap items-center gap-x-2 px-2 py-0.5"
          key={founderId}
        >
          <a
            className="font-display text-lg leading-tight no-underline hover:underline max-sm:flex-1"
            href={formatRoute({ id: founderId, view: "tree" })}
          >
            {name}
          </a>
          <PersonChip
            className="text-sm max-sm:order-last max-sm:-ms-2 max-sm:basis-full sm:flex-1"
            morphSlot={LINEAGE_SLOT}
            personId={founderId}
          />
          {descendants > 0 ? (
            <span className="text-muted-foreground text-xs tabular-nums">
              {t("overview.lineageDescendants", { count: descendants })}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
};

const PersonList = ({ ids, slot }: { ids: string[]; slot: string }) => (
  <ul className="-mx-2 flex flex-col">
    {ids.map((id) => (
      <li key={id}>
        <PersonChip className="w-full py-1.5" morphSlot={slot} personId={id} />
      </li>
    ))}
  </ul>
);

/** First and last year anything is recorded for, e.g. "1637 bis 2019". */
const useYearSpan = (): string | null => {
  const { t } = useTranslation("shell");
  const snapshot = useSnapshot();
  return useMemo(() => {
    let from = Number.POSITIVE_INFINITY;
    let to = Number.NEGATIVE_INFINITY;
    for (const person of snapshot.persons.values()) {
      const year = yearOfEvent(birthOf(snapshot, person.id));
      if (year !== null) {
        from = Math.min(from, year);
        to = Math.max(to, year);
      }
    }
    return Number.isFinite(from) && to > from
      ? t("overview.span", { from, to })
      : null;
  }, [snapshot, t]);
};

export const OverviewView = () => {
  const { t } = useTranslation("shell");
  const snapshot = useSnapshot();
  const name = useApp(projectName);
  const visits = useHistory((state) => state.visits);
  const span = useYearSpan();
  const homeId = snapshot.meta.get(META_KEYS.homePersonId);
  const locale = useLocale();
  const lineages = useMemo(
    () => lineagesOf(snapshot, locale),
    [snapshot, locale]
  );
  const firstSteps = useFirstSteps();

  if (snapshot.persons.size === 0 && firstSteps) {
    return (
      <Page title={t("nav.overview")}>
        <div className="mx-auto flex max-w-4xl flex-col gap-8">
          <div className="flex flex-col gap-1.5">
            <h2 className="font-display text-4xl leading-[1.1] max-md:text-3xl">
              {name}
            </h2>
            <p className="text-muted-foreground text-pretty">
              {t("overview.firstSteps.lead")}
            </p>
          </div>
          <FirstSteps model={firstSteps} />
          <ImportOffer />
        </div>
      </Page>
    );
  }

  if (snapshot.persons.size === 0) {
    return (
      <Page title={t("nav.overview")}>
        <EmptyState
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                data-variant="solid"
                onClick={() => {
                  openNewPerson();
                }}
              >
                <UserPlusIcon aria-hidden="true" />
                {t("overview.quickAdd")}
              </Button>
              <Button
                onClick={async () => {
                  await run(pickAndImport);
                }}
              >
                <FileUpIcon aria-hidden="true" />
                {t("start:import.action")}
              </Button>
            </div>
          }
          description={t("overview.noPersonsHint")}
          icon={<TreeDeciduousIcon />}
          title={t("overview.noPersons")}
        />
      </Page>
    );
  }

  const recent = [...snapshot.persons.values()]
    .toSorted((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, RECENT_COUNT)
    .map((person) => person.id);
  const visited = liveVisits(
    snapshot,
    visits.filter((visit) => visit.kind === "person"),
    VISITED_COUNT
  ).map((visit) => visit.id);

  return (
    <Page
      actions={
        <KeyTip command="app.newPerson" label={t("overview.addPerson")}>
          <Button
            data-variant="solid"
            onClick={() => {
              openNewPerson();
            }}
          >
            <UserPlusIcon aria-hidden="true" />
            {t("overview.addPerson")}
          </Button>
        </KeyTip>
      }
      title={t("nav.overview")}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-10">
        <div className="flex flex-col gap-1.5">
          <h2 className="font-display text-4xl leading-[1.1] max-md:text-3xl">
            {name}
          </h2>
          {span ? (
            <p className="text-muted-foreground text-sm tabular-nums">{span}</p>
          ) : null}
        </div>
        {firstSteps ? <FirstSteps model={firstSteps} /> : null}
        <div className="border-border grid grid-cols-3 gap-x-6 gap-y-6 border-y py-6 sm:grid-cols-5">
          <Stat
            label={t("overview.stats.persons")}
            value={snapshot.persons.size}
            view="persons"
          />
          <Stat
            label={t("overview.stats.families")}
            value={snapshot.families.size}
            view="families"
          />
          <Stat
            label={t("overview.stats.places")}
            value={snapshot.places.size}
            view="places"
          />
          <Stat
            label={t("overview.stats.sources")}
            value={snapshot.sources.size}
            view="sources"
          />
          <Stat
            label={t("overview.stats.media")}
            value={originalMedia(snapshot.media.values()).length}
            view="media"
          />
        </div>
        <OnThisDay />
        {homeId && snapshot.persons.has(homeId) ? (
          <Section title={t("overview.homePerson")}>
            <HomePerson personId={homeId} />
          </Section>
        ) : null}
        {lineages.length > 0 ? (
          <Section title={t("overview.lineages")}>
            <Lineages lineages={lineages} />
          </Section>
        ) : null}
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
          {visited.length > 0 ? (
            <Section title={t("recent.title")}>
              <PersonList ids={visited} slot="overview-visited" />
            </Section>
          ) : null}
          <Section title={t("overview.recent")}>
            <PersonList ids={recent} slot="overview-recent" />
          </Section>
        </div>
        <Section title={t("settings:storage.section")}>
          <BackupCard wide />
        </Section>
      </div>
    </Page>
  );
};
