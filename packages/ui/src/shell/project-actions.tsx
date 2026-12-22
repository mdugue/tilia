import { Button } from "@ui-sdk/react/button";
import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  Progress,
  ProgressIndicator,
  ProgressTrack,
} from "@ui-sdk/react/progress";
import { useState } from "react";

import { Option } from "../components/option";
import { useTranslation } from "../i18n";
import { copyName, runCreate, runDuplicate } from "../lib/project-actions";
import type { NewProject } from "../lib/project-actions";
import { run } from "../lib/run";
import { loadDemoProject, projectName, useApp } from "../state/app";
import type { DemoKind } from "../state/app";
import { useCanLinkFiles, useLinkedFile } from "../state/linked-file";
import { useStorageKind } from "../state/storage";
import { sidebarDrawer } from "./sidebar-layout";

interface NewProjectFormProps {
  title: string;
  description: string | null;
  /** The name offered. */
  offered: string;
  /** The name where the field is left empty. */
  fallback: string;
  /** What the button says where no place is asked for next. */
  action: string;
  make: (project: NewProject) => Promise<unknown>;
  close: () => void;
}

/**
 * Asks for the name of a project about to be made and, where it can be kept
 * in a file, whether it is. Who works in a file goes on in one: the choice
 * is made that way already, and the button leads on to the place (D-136).
 */
const NewProjectForm = ({
  action,
  close,
  description,
  fallback,
  make,
  offered,
  title,
}: NewProjectFormProps) => {
  const { t } = useTranslation("start");
  const canLink = useCanLinkFiles();
  const [name, setName] = useState(offered);
  const [wanted, setWanted] = useState(
    () => useLinkedFile.getState().file !== null
  );
  // The dialog stays open behind the system's own, for whoever cancels there.
  const [asking, setAsking] = useState(false);
  const inFile = canLink && wanted;
  const submit = async () => {
    setAsking(true);
    await make({ inFile, name: name.trim() || fallback, onAnswered: close });
    setAsking(false);
  };
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!asking) {
          void submit();
        }
      }}
    >
      <div>
        <DialogTitle>{title}</DialogTitle>
        {description ? (
          <DialogDescription>{description}</DialogDescription>
        ) : null}
      </div>
      <Field>
        <FieldLabel>{t("create.nameLabel")}</FieldLabel>
        <Input
          autoFocus
          onFocus={(event) => {
            event.currentTarget.select();
          }}
          onValueChange={(value: string) => {
            setName(value);
          }}
          placeholder={fallback}
          value={name}
        />
      </Field>
      {canLink ? (
        <Option
          checked={wanted}
          hint={t(wanted ? "create.inFileHint" : "create.inBrowserHint")}
          onChange={setWanted}
        >
          {t("create.inFile")}
        </Option>
      ) : null}
      <div className="flex justify-end gap-2" data-slot="form-actions">
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        <Button data-variant="solid" disabled={asking} type="submit">
          {inFile ? t("create.choosePlace") : action}
        </Button>
      </div>
    </form>
  );
};

interface CreateProjectOptions {
  /** Runs once the new project is open. */
  onCreated?: () => void;
}

const createDialog = createDialogController<CreateProjectOptions>();

/** Asks for a new project; `onCreated` runs once it is open. */
export const openCreateProject = (onCreated?: () => void): void => {
  sidebarDrawer.close();
  void createDialog.open({ payload: { onCreated } });
};

const CreateProjectForm = ({ onCreated }: CreateProjectOptions) => {
  const { t } = useTranslation("start");
  const storage = useStorageKind();
  const canLink = useCanLinkFiles();
  return (
    <NewProjectForm
      action={t("common:actions.create")}
      close={() => {
        createDialog.close();
      }}
      // Where there is a choice of the place, the choice says it.
      description={canLink ? null : t(`create.description.${storage}`)}
      fallback={t("create.defaultName")}
      make={async (project) => {
        if (await runCreate(project)) {
          onCreated?.();
        }
      }}
      offered=""
      title={t("create.title")}
    />
  );
};

export const CreateProjectDialog = () => (
  <Dialog controller={createDialog}>
    <DialogBackdrop />
    <DialogContent<CreateProjectOptions>>
      {(state) => <CreateProjectForm onCreated={state.payload?.onCreated} />}
    </DialogContent>
  </Dialog>
);

const duplicateDialog = createDialogController();

/** Asks for the name and the place of a copy of the open project. */
export const openDuplicate = (): void => {
  sidebarDrawer.close();
  void duplicateDialog.open();
};

const DuplicateForm = () => {
  const { t } = useTranslation("shell");
  const name = useApp(projectName);
  const offered = copyName();
  return (
    <NewProjectForm
      action={t("project.duplicateAction")}
      close={() => {
        duplicateDialog.close();
      }}
      description={t("project.duplicateText", { name })}
      fallback={offered}
      make={runDuplicate}
      offered={offered}
      title={t("project.duplicateTitle")}
    />
  );
};

/** Says before a copy is made which of the two is worked on afterwards. */
export const DuplicateDialog = () => (
  <Dialog controller={duplicateDialog}>
    <DialogBackdrop />
    <DialogContent>
      <DuplicateForm />
    </DialogContent>
  </Dialog>
);

const PERCENT = 100;

/**
 * Builds one of the demo projects. `progress` is 0..1 while it is being
 * built (the large one takes a while) and `null` otherwise.
 */
export const useDemoLoader = (
  onLoaded?: () => void
): { load: (kind: DemoKind) => Promise<void>; progress: number | null } => {
  const [progress, setProgress] = useState<number | null>(null);
  const load = async (kind: DemoKind) => {
    setProgress(0);
    const loaded = await run(
      async () => await loadDemoProject(kind, setProgress)
    );
    setProgress(null);
    if (loaded) {
      onLoaded?.();
    }
  };
  return { load, progress };
};

export const DemoProgress = ({ progress }: { progress: number }) => {
  const { t } = useTranslation("start");
  return (
    <div className="flex w-full flex-col gap-2">
      <Progress
        aria-label={t("demo.loading")}
        className="w-full"
        value={Math.round(progress * PERCENT)}
      >
        <ProgressTrack>
          <ProgressIndicator />
        </ProgressTrack>
      </Progress>
      <p aria-hidden="true" className="text-muted-foreground text-xs">
        {t("demo.loading")}
      </p>
    </div>
  );
};
