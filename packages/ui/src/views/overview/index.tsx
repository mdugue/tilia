import { Button } from "@ui-sdk/react/button";
import { lineagesOf, META_KEYS, originalMedia } from "@urahn/core";
import type { FigureSpan, Lineage } from "@urahn/core";
import {
  FileUpIcon,
  NetworkIcon,
  TreeDeciduousIcon,
  UserPlusIcon,
} from "lucide-react";
import { useMemo, useState } from "react";

import { BackupCard } from "../../components/backup-card";
import { EmptyState, Page, Section } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { KeyTip } from "../../keys/key-tip";
import { run } from "../../lib/run";
import {
  pickAndImport,
  projectName,
  useApp,
  useSnapshot,
} from "../../state/app";
import { liveVisits, useHistory } from "../../state/history";
import { formatRoute, navigate } from "../../state/router";
import type { ViewName } from "../../state/router";
import { openNewPerson } from "../../state/ui";
import { FirstSteps, ImportOffer, useFirstSteps } from "../first-steps";
import { showInTree } from "../tree/root";
import { FamilyBandChart } from "./band";
import { Figures } from "./figures";
import { Upcoming } from "./upcoming";

/** People offered to go on with: visited last, else changed last. */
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

/** Who to go on with: the persons visited last, else those changed last. */
const useContinue = (): string[] => {
  const snapshot = useSnapshot();
  const visits = useHistory((state) => state.visits);
  const visited = liveVisits(
    snapshot,
    visits.filter((visit) => visit.kind === "person"),
    CONTINUE_COUNT
  ).map((visit) => visit.id);
  if (visited.length > 0) {
    return visited;
  }
  return [...snapshot.persons.values()]
    .toSorted((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, CONTINUE_COUNT)
    .map((person) => person.id);
};

export const OverviewView = () => {
  const { t } = useTranslation("shell");
  const snapshot = useSnapshot();
  const name = useApp(projectName);
  const storedHome = snapshot.meta.get(META_KEYS.homePersonId);
  const homeId =
    storedHome && snapshot.persons.has(storedHome) ? storedHome : null;
  const people = useContinue();
  const [pointed, setPointed] = useState<FigureSpan | null>(null);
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
            <FamilyBandChart mark={pointed} />
          </div>
        </div>
        {firstSteps ? <FirstSteps model={firstSteps} /> : null}
        <Figures homeId={homeId} onPoint={setPointed} />
        <Section title={t("overview.continue")}>
          <div className="-mx-2 flex flex-wrap gap-x-1">
            {people.map((id) => (
              <PersonChip
                className="py-1.5"
                key={id}
                morphSlot={CONTINUE_SLOT}
                personId={id}
              />
            ))}
          </div>
        </Section>
        {lineages.length > 0 ? (
          <Section title={t("overview.lineages")}>
            <Lineages lineages={lineages} />
          </Section>
        ) : null}
        <Section title={t("settings:storage.section")}>
          <BackupCard wide />
        </Section>
      </div>
    </Page>
  );
};
