import { Button } from "@ui-sdk/react/button";
import { lineagesOf, originalMedia } from "@urahn/core";
import type { Lineage } from "@urahn/core";
import {
  FileUpIcon,
  HistoryIcon,
  NetworkIcon,
  TreeDeciduousIcon,
  UserPlusIcon,
} from "lucide-react";
import { useMemo } from "react";

import { BackupStrip } from "../../components/backup-card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../components/empty";
import { Page, Section } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { KeyTip } from "../../keys/key-tip";
import { run } from "../../lib/run";
import { projectName, useApp, useSnapshot } from "../../state/app";
import { liveVisits, useHistory } from "../../state/history";
import { pickAndOpen } from "../../state/merging";
import { formatRoute, navigate } from "../../state/router";
import type { ViewName } from "../../state/router";
import { openNewPerson } from "../../state/ui";
import { FirstSteps, ImportOffer, useFirstSteps } from "../first-steps";
import { OnThisDay } from "../on-this-day";
import { followTreeLink, showInTree, useTreeAhead } from "../tree/root";
import { FamilyBandChart } from "./band";
import { homeIdOf } from "./figure-list";
import { Figures } from "./figures";
import { Upcoming } from "./upcoming";

/** How many persons the block "Weiter, wo du warst" offers. */
const CONTINUE_COUNT = 6;
const CONTINUE_SLOT = "overview-continue";
const LINEAGE_SLOT = "overview-lineages";

interface StatProps {
  label: string;
  value: number;
  view: Exclude<ViewName, "person">;
}

const Stat = ({ label, value, view }: StatProps) => {
  const locale = useLocale();
  return (
    <a
      className="text-muted-foreground hover:text-foreground no-underline transition-colors"
      href={`#/${view}`}
    >
      <span className="text-foreground font-medium tabular-nums">
        {value.toLocaleString(locale)}
      </span>{" "}
      {label}
    </a>
  );
};

/** How many records of each kind, each leading to its register. */
const Counts = () => {
  const { t } = useTranslation("shell");
  const snapshot = useSnapshot();
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1">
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
    </p>
  );
};

/**
 * The named lines of the family: the name leads into the tree of the
 * person the line begins with, the person to their profile.
 */
const Lineages = ({ lineages }: { lineages: readonly Lineage[] }) => {
  const { t } = useTranslation("shell");
  return (
    <ul className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-4 sm:grid-cols-3 sm:gap-y-0">
      {lineages.map(({ descendants, founderId, name }) => (
        <li
          className="col-span-full grid grid-cols-subgrid items-center"
          key={founderId}
        >
          <a
            className="font-display min-w-0 truncate text-lg leading-tight no-underline hover:underline"
            href={formatRoute({ id: founderId, view: "tree" })}
            onClick={followTreeLink}
          >
            {name}
          </a>
          <PersonChip
            className="-mx-2 justify-self-start max-sm:order-last max-sm:col-span-full"
            lifespan={false}
            morphSlot={LINEAGE_SLOT}
            personId={founderId}
          />
          <span className="text-muted-foreground text-sm tabular-nums">
            {descendants > 0
              ? t("overview.lineageDescendants", { count: descendants })
              : null}
          </span>
        </li>
      ))}
    </ul>
  );
};

/**
 * Who to go on with: the persons whose profile was opened last. A
 * project nobody has looked around in yet has none; the block then says
 * so instead of filling itself with persons nobody chose.
 */
const useContinue = (): string[] => {
  const snapshot = useSnapshot();
  const visits = useHistory((state) => state.visits);
  return liveVisits(
    snapshot,
    visits.filter((visit) => visit.kind === "person"),
    CONTINUE_COUNT
  ).map((visit) => visit.id);
};

export const OverviewView = () => {
  const { t } = useTranslation("shell");
  const snapshot = useSnapshot();
  const name = useApp(projectName);
  const homeId = homeIdOf(snapshot);
  const people = useContinue();
  const locale = useLocale();
  const lineages = useMemo(
    () => lineagesOf(snapshot, locale),
    [snapshot, locale]
  );
  const firstSteps = useFirstSteps();
  // "Im Stammbaum zeigen" is the way on from here: its tree is laid out ahead.
  useTreeAhead(homeId);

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
        <Empty>
          <EmptyHeader>
            <EmptyMedia>
              <TreeDeciduousIcon />
            </EmptyMedia>
            <EmptyTitle>{t("overview.noPersons")}</EmptyTitle>
            <EmptyDescription>{t("overview.noPersonsHint")}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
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
                await run(pickAndOpen);
              }}
            >
              <FileUpIcon aria-hidden="true" />
              {t("start:import.action")}
            </Button>
          </EmptyContent>
        </Empty>
      </Page>
    );
  }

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
      <div className="mx-auto flex max-w-4xl flex-col gap-12">
        <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-8">
          <div className="flex min-w-72 flex-1 flex-col gap-3 pt-4">
            <h2 className="font-display text-4xl leading-[1.1] max-md:text-3xl">
              {name}
            </h2>
            <Counts />
            <div className="flex pt-1">
              <Button
                onClick={() => {
                  if (homeId) {
                    showInTree(homeId, "graph");
                  } else {
                    navigate({ view: "tree" });
                  }
                }}
              >
                <NetworkIcon aria-hidden="true" />
                {t("overview.openTree")}
              </Button>
            </div>
            <div className="max-w-md pt-6">
              <Upcoming />
            </div>
          </div>
          <div className="flex min-w-72 flex-1 pt-6">
            <FamilyBandChart />
          </div>
        </div>
        {firstSteps ? <FirstSteps model={firstSteps} /> : null}
        <Figures homeId={homeId} />
        <OnThisDay />
        <Section title={t("overview.continue")}>
          {people.length > 0 ? (
            <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-3">
              {people.map((id) => (
                <li className="flex min-w-0" key={id}>
                  <PersonChip
                    className="-mx-2 py-1.5"
                    lifespan={false}
                    morphSlot={CONTINUE_SLOT}
                    personId={id}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <Empty size="section">
              <EmptyHeader>
                <EmptyMedia>
                  <HistoryIcon />
                </EmptyMedia>
                <EmptyTitle>{t("overview.continueEmpty.title")}</EmptyTitle>
                <EmptyDescription>
                  {t("overview.continueEmpty.description")}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </Section>
        {lineages.length > 0 ? (
          <Section title={t("overview.lineages")}>
            <Lineages lineages={lineages} />
          </Section>
        ) : null}
        <BackupStrip />
      </div>
    </Page>
  );
};
