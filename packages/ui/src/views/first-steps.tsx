import { createLocalStorage } from "@ui-sdk/core";
import { Button } from "@ui-sdk/react/button";
import { META_KEYS, originalMedia, parentsOf } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { CheckIcon, FileUpIcon } from "lucide-react";
import { useCallback, useMemo, useSyncExternalStore } from "react";

import { FileDrop } from "../components/file-drop";
import { PersonText } from "../components/person-text";
import { TutorialLink } from "../components/tutorials/tutorial-video";
import type { TutorialId } from "../components/tutorials/tutorials";
import { useTranslation } from "../i18n";
import { runBackup } from "../lib/backup-action";
import { run } from "../lib/run";
import { useApp, useSnapshot } from "../state/app";
import { useLastBackup } from "../state/backup";
import { useLinkedFile } from "../state/linked-file";
import { openDropped, pickAndOpen } from "../state/merging";
import { navigate } from "../state/router";
import { projectKey } from "../state/storage-keys";
import { openNewPerson } from "../state/ui";

/*
 * "Erste Schritte" on the overview of a new project: four things that make
 * a family tree out of an empty one, beginning with any first person (the
 * user need not be in the tree), each with the way to do it and, where
 * there is one, the video that shows it. Done steps tick themselves off;
 * the list goes once everything is done or the user hides it.
 */

/** A tree this large was not started here: it needs no first steps. */
const FIRST_STEPS_LIMIT = 25;
const HIDDEN = "hidden";

const hiddenOf = (projectId: string) =>
  createLocalStorage(projectKey("firstSteps", projectId));

const NEVER_HIDDEN = {
  get: (): string | null => null,
  subscribe: () => () => null,
};

/** Whether the first steps were hidden in this project, also from another tab. */
const useHidden = (projectId: string | undefined): boolean => {
  const storage = useMemo(
    () => (projectId ? hiddenOf(projectId) : NEVER_HIDDEN),
    [projectId]
  );
  const subscribe = useCallback(
    (listener: () => void) => storage.subscribe(listener),
    [storage]
  );
  const read = useCallback(() => storage.get(), [storage]);
  return useSyncExternalStore(subscribe, read) === HIDDEN;
};

/**
 * The person the later steps work from: the home person, else the first one
 * entered. Any person will do; nothing here asks for the home person.
 */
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

type StepId = "person" | "ancestors" | "photo" | "backup";

interface Step {
  id: StepId;
  done: boolean;
  act: () => void;
  /** Works from a person, so it waits until the tree has one. */
  needsPerson?: boolean;
  tutorial?: TutorialId;
}

/** The first steps of the open project, while they have something to offer. */
export interface FirstStepsModel {
  projectId: string;
  steps: Step[];
  startId: string | null;
}

const hasPhoto = (snapshot: TreeSnapshot): boolean =>
  originalMedia(snapshot.media.values()).length > 0;

/**
 * The first steps of the open project, or null where they are not shown:
 * hidden, all done, or a tree too large to have been started here.
 */
export const useFirstSteps = (): FirstStepsModel | null => {
  const projectId = useApp((state) => state.project?.ref.id);
  const hidden = useHidden(projectId);
  const snapshot = useSnapshot();
  const lastBackup = useLastBackup();
  const onFile = useLinkedFile(
    (state) => state.file !== null && state.problem === null
  );
  return useMemo(() => {
    if (!projectId || hidden || snapshot.persons.size >= FIRST_STEPS_LIMIT) {
      return null;
    }
    const startId = startPersonOf(snapshot);
    const person = (act: (id: string) => void) => () => {
      if (startId) {
        act(startId);
      }
    };
    const steps: Step[] = [
      { act: openNewPerson, done: startId !== null, id: "person" },
      {
        act: person((id) => {
          navigate({ edit: true, id, mode: "graph", view: "tree" });
        }),
        done: startId !== null && hasGrandparent(snapshot, startId),
        id: "ancestors",
        needsPerson: true,
        tutorial: "addRelatives",
      },
      {
        act: person((id) => {
          navigate({ edit: true, id, view: "person" });
        }),
        done: hasPhoto(snapshot),
        id: "photo",
        needsPerson: true,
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
    return steps.every((step) => step.done)
      ? null
      : { projectId, startId, steps };
  }, [projectId, hidden, snapshot, lastBackup, onFile]);
};

const StepRow = ({
  step,
  index,
  next,
  startId,
}: {
  step: Step;
  /** Counted from 1. */
  index: number;
  next: boolean;
  startId: string | null;
}) => {
  const { t } = useTranslation("shell");
  const showsPerson = step.id === "person" && step.done && startId !== null;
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
          <Button
            data-variant={next ? "solid" : undefined}
            disabled={step.needsPerson === true && startId === null}
            onClick={() => {
              step.act();
            }}
          >
            {t(`overview.firstSteps.${step.id}.action`)}
          </Button>
        </div>
      )}
    </li>
  );
};

export const FirstSteps = ({
  model: { projectId, steps, startId },
}: {
  model: FirstStepsModel;
}) => {
  const { t } = useTranslation("shell");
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
        <Button
          className="text-muted-foreground -me-2"
          data-variant="ghost"
          onClick={() => {
            hiddenOf(projectId).set(HIDDEN);
          }}
        >
          {t("overview.firstSteps.hide")}
        </Button>
      </div>
      <ol className="m-0 list-none p-0">
        {steps.map((step, index) => (
          <StepRow
            index={index + 1}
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

/** A tree file dropped on the offer is imported. */
const importFirst = ([file]: File[]) => {
  if (file) {
    void run(async () => {
      await openDropped(file);
    });
  }
};

/**
 * The way in for a tree from another program: a file is chosen, or dropped
 * on the offer itself.
 */
export const ImportOffer = () => {
  const { t } = useTranslation("shell");
  return (
    <FileDrop
      className="border-input data-[dragging]:border-accent data-[dragging]:bg-accent-soft flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-dashed px-4 py-3.5"
      onFiles={importFirst}
      render={<section aria-labelledby="import-offer" />}
    >
      <span
        aria-hidden="true"
        className="bg-control flex size-9 shrink-0 items-center justify-center rounded-lg"
      >
        <FileUpIcon className="size-5" />
      </span>
      <div className="flex min-w-0 flex-1 basis-56 flex-col">
        <h2 className="font-semibold" id="import-offer">
          {t("overview.firstSteps.import.title")}
        </h2>
        <span className="text-muted-foreground text-sm text-pretty">
          {t("overview.firstSteps.import.text")}
        </span>
      </div>
      <TutorialLink id="openGedcom" />
      <Button
        onClick={async () => {
          await run(pickAndOpen);
        }}
      >
        {t("overview.firstSteps.import.action")}
      </Button>
    </FileDrop>
  );
};
