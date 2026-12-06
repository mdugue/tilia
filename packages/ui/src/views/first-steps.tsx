import { createLocalStorage } from "@ui-sdk/core";
import { Button } from "@ui-sdk/react/button";
import { META_KEYS, originalMedia, parentsOf } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { CheckIcon, FileUpIcon } from "lucide-react";
import { useMemo, useSyncExternalStore } from "react";

import { PersonText } from "../components/person-text";
import { TutorialLink } from "../components/tutorials/tutorial-video";
import type { TutorialId } from "../components/tutorials/tutorials";
import { useTranslation } from "../i18n";
import { runBackup } from "../lib/backup-action";
import { run } from "../lib/run";
import { pickAndImport, useApp, useSnapshot } from "../state/app";
import { useLastBackup } from "../state/backup";
import { useLinkedFile } from "../state/linked-file";
import { navigate } from "../state/router";
import { openNewPerson } from "../state/ui";

/*
 * "Erste Schritte" on the overview of a new project: four things that make
 * a family tree out of an empty one, each with the way to do it and, where
 * there is one, the video that shows it. Done steps tick themselves off;
 * the list goes once everything is done or the user hides it.
 */

/** A tree this large was not started here: it needs no first steps. */
const FIRST_STEPS_LIMIT = 25;
const HIDDEN = "hidden";

const hiddenOf = (projectId: string) =>
  createLocalStorage(`urahn.firstSteps.${projectId}`);

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const useHidden = (projectId: string | undefined): boolean =>
  useSyncExternalStore(subscribe, () =>
    projectId ? hiddenOf(projectId).get() === HIDDEN : false
  );

const hide = (projectId: string): void => {
  hiddenOf(projectId).set(HIDDEN);
  for (const listener of listeners) {
    listener();
  }
};

/** The person the tree starts from: the home person, else the first one entered. */
const startPersonOf = (snapshot: TreeSnapshot): string | null => {
  const home = snapshot.meta.get(META_KEYS.homePersonId);
  if (home && snapshot.persons.has(home)) {
    return home;
  }
  // Ids are UUIDv7, so the smallest is the oldest.
  let first: string | null = null;
  for (const id of snapshot.persons.keys()) {
    if (first === null || id < first) {
      first = id;
    }
  }
  return first;
};

const hasGrandparent = (snapshot: TreeSnapshot, personId: string): boolean =>
  parentsOf(snapshot, personId).some(
    ({ parentId }) => parentsOf(snapshot, parentId).length > 0
  );

type StepId = "self" | "ancestors" | "photo" | "backup";

interface Step {
  id: StepId;
  done: boolean;
  /** Absent while it cannot be done yet. */
  act?: () => void;
  tutorial?: TutorialId;
}

const useSteps = (): { steps: Step[]; startId: string | null } => {
  const snapshot = useSnapshot();
  const lastBackup = useLastBackup();
  const onFile = useLinkedFile(
    (state) => state.file !== null && state.problem === null
  );
  return useMemo(() => {
    const startId = startPersonOf(snapshot);
    const person = startId
      ? (act: (id: string) => void) => () => {
          act(startId);
        }
      : () => () => {
          // Nothing to do before there is a person.
        };
    const steps: Step[] = [
      { act: openNewPerson, done: startId !== null, id: "self" },
      {
        act: person((id) => {
          navigate({ edit: true, id, mode: "graph", view: "tree" });
        }),
        done: startId !== null && hasGrandparent(snapshot, startId),
        id: "ancestors",
        tutorial: "addRelatives",
      },
      {
        act: person((id) => {
          navigate({ edit: true, id, view: "person" });
        }),
        done: originalMedia(snapshot.media.values()).length > 0,
        id: "photo",
      },
      {
        act: () => {
          void runBackup();
        },
        done: lastBackup !== null || onFile,
        id: "backup",
        tutorial: "backup",
      },
    ];
    return { startId, steps };
  }, [snapshot, lastBackup, onFile]);
};

const StepRow = ({
  step,
  next,
  startId,
}: {
  step: Step;
  next: boolean;
  startId: string | null;
}) => {
  const { t } = useTranslation("shell");
  const index = ["self", "ancestors", "photo", "backup"].indexOf(step.id) + 1;
  const showsPerson = step.id === "self" && step.done && startId !== null;
  return (
    <li className="border-border flex flex-wrap items-center gap-x-4 gap-y-2 border-t py-3.5">
      <span
        aria-hidden="true"
        className={`flex size-6.5 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
          step.done
            ? "bg-accent text-background"
            : "border-input text-muted-foreground border-[1.5px]"
        }`}
      >
        {step.done ? <CheckIcon className="size-3.5" strokeWidth={3} /> : index}
      </span>
      <div className="flex min-w-0 flex-1 basis-48 flex-col">
        <span
          className={`text-[0.9375rem] font-semibold ${step.done ? "text-muted-foreground line-through" : ""}`}
        >
          <span className="sr-only">
            {t(
              step.done
                ? "overview.firstSteps.done"
                : "overview.firstSteps.open"
            )}
          </span>
          {t(`overview.firstSteps.${step.id}.title`)}
        </span>
        {showsPerson ? (
          <PersonText className="text-sm" personId={startId} />
        ) : (
          <span className="text-muted-foreground text-sm text-pretty">
            {t(`overview.firstSteps.${step.id}.text`)}
          </span>
        )}
      </div>
      {step.done ? null : (
        <div className="ms-10.5 flex flex-wrap items-center gap-x-4 gap-y-2 sm:ms-0">
          {step.tutorial ? <TutorialLink id={step.tutorial} /> : null}
          {step.act ? (
            <Button
              data-variant={next ? "solid" : undefined}
              disabled={step.id !== "self" && startId === null}
              onClick={() => {
                step.act?.();
              }}
            >
              {t(`overview.firstSteps.${step.id}.action`)}
            </Button>
          ) : null}
        </div>
      )}
    </li>
  );
};

/** Whether the first steps still have something to offer in this project. */
export const useFirstSteps = (): boolean => {
  const projectId = useApp((state) => state.project?.ref.id);
  const hidden = useHidden(projectId);
  const snapshot = useSnapshot();
  const { steps } = useSteps();
  return (
    !hidden &&
    snapshot.persons.size < FIRST_STEPS_LIMIT &&
    steps.some((step) => !step.done)
  );
};

export const FirstSteps = () => {
  const { t } = useTranslation("shell");
  const projectId = useApp((state) => state.project?.ref.id);
  const { steps, startId } = useSteps();
  const done = steps.filter((step) => step.done).length;
  const next = steps.find((step) => !step.done)?.id;
  return (
    <section
      aria-labelledby="first-steps"
      className="border-border bg-elevated rounded-xl border px-5 pt-1"
    >
      <div className="flex items-center gap-3 py-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4 gap-y-0.5">
          <h2
            className="text-muted-foreground flex-1 text-xs font-medium tracking-wide whitespace-nowrap uppercase"
            id="first-steps"
          >
            {t("overview.firstSteps.title")}
          </h2>
          <span className="text-muted-foreground text-xs tabular-nums">
            {t("overview.firstSteps.progress", {
              done,
              total: steps.length,
            })}
          </span>
        </div>
        {projectId ? (
          <Button
            className="text-muted-foreground -me-2"
            data-variant="ghost"
            onClick={() => {
              hide(projectId);
            }}
          >
            {t("overview.firstSteps.hide")}
          </Button>
        ) : null}
      </div>
      <ol className="m-0 list-none p-0">
        {steps.map((step) => (
          <StepRow
            key={step.id}
            next={step.id === next}
            startId={startId}
            step={step}
          />
        ))}
      </ol>
    </section>
  );
};

/** For an empty project: the way to bring a tree from another program. */
export const ImportOffer = () => {
  const { t } = useTranslation("shell");
  return (
    <div className="border-input flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-dashed px-4 py-3.5">
      <span
        aria-hidden="true"
        className="bg-control flex size-9 shrink-0 items-center justify-center rounded-lg"
      >
        <FileUpIcon className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 basis-56 flex-col">
        <span className="font-semibold">
          {t("overview.firstSteps.import.title")}
        </span>
        <span className="text-muted-foreground text-sm text-pretty">
          {t("overview.firstSteps.import.text")}
        </span>
      </div>
      <TutorialLink id="openGedcom" />
      <Button
        onClick={async () => {
          await run(pickAndImport);
        }}
      >
        {t("overview.firstSteps.import.action")}
      </Button>
    </div>
  );
};
