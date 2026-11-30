import { META_KEYS } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { FileUpIcon, TreeDeciduousIcon, UserPlusIcon } from "lucide-react";

import { EmptyState, Page, Section } from "../components/page";
import { PersonChip } from "../components/person-chip";
import { useTranslation } from "../i18n";
import { projectName, useApp, useSnapshot } from "../state/app";
import { navigate } from "../state/router";
import type { ViewName } from "../state/router";
import { openNewPerson, openTransfer } from "../state/ui";

const RECENT_COUNT = 8;
const TASK_COUNT = 6;

const Stat = ({
  label,
  value,
  view,
}: {
  label: string;
  value: number;
  view: Exclude<ViewName, "person">;
}) => (
  <a
    className="border-border bg-elevated hover:bg-muted flex flex-col rounded-lg border px-4 py-3"
    href={`#/${view}`}
  >
    <span className="text-2xl font-semibold tabular-nums">{value}</span>
    <span className="text-muted-foreground text-xs">{label}</span>
  </a>
);

export const OverviewView = () => {
  const { t } = useTranslation("shell");
  const snapshot = useSnapshot();
  const name = useApp(projectName);
  const focusId = useApp((state) => state.focusPersonId);
  const homeId = snapshot.meta.get(META_KEYS.homePersonId);

  if (snapshot.persons.size === 0) {
    return (
      <Page title={name}>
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
                onClick={() => {
                  openTransfer();
                }}
              >
                <FileUpIcon aria-hidden="true" />
                {t("project.transfer")}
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
    .slice(0, RECENT_COUNT);
  const openTasks = [...snapshot.tasks.values()]
    .filter((task) => task.status === "open" || task.status === "in_progress")
    .toSorted((a, b) => b.updatedAt - a.updatedAt);

  return (
    <Page
      subtitle={t("common:count.persons", { count: snapshot.persons.size })}
      title={name}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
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
            label={t("overview.stats.events")}
            value={snapshot.events.size}
            view="persons"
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
            value={snapshot.media.size}
            view="media"
          />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-6">
            {homeId && snapshot.persons.has(homeId) ? (
              <Section title={t("overview.homePerson")}>
                <div className="border-border bg-elevated rounded-lg border p-1">
                  <PersonChip className="w-full" personId={homeId} />
                </div>
              </Section>
            ) : null}
            {focusId && focusId !== homeId ? (
              <Section title={t("overview.focusPerson")}>
                <div className="border-border bg-elevated rounded-lg border p-1">
                  <PersonChip className="w-full" personId={focusId} />
                </div>
              </Section>
            ) : null}
            <Section
              actions={
                <a className="text-primary text-xs" href="#/tasks">
                  {t("overview.viewAll")}
                </a>
              }
              title={`${t("overview.openTasks")} · ${openTasks.length}`}
            >
              <ul className="border-border bg-elevated flex flex-col rounded-lg border p-1">
                {openTasks.slice(0, TASK_COUNT).map((task) => (
                  <li key={task.id}>
                    <button
                      className="hover:bg-muted flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left"
                      onClick={() => {
                        navigate({ view: "tasks" });
                      }}
                      type="button"
                    >
                      <span
                        aria-hidden="true"
                        className={`size-2 shrink-0 rounded-full ${task.priority === "high" ? "bg-destructive" : "bg-input"}`}
                      />
                      <span className="min-w-0 flex-1 truncate">
                        {task.title}
                      </span>
                      <span className="text-muted-foreground shrink-0 text-xs">
                        {t(`domain:taskStatus.${task.status}`)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </Section>
          </div>
          <Section title={t("overview.recent")}>
            <ul className="border-border bg-elevated flex flex-col rounded-lg border p-1">
              {recent.map((person) => (
                <li key={person.id}>
                  <PersonChip className="w-full" personId={person.id} />
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </Page>
  );
};
