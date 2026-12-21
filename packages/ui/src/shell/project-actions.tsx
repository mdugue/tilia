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

import { useTranslation } from "../i18n";
import { run } from "../lib/run";
import { createProject, loadDemoProject } from "../state/app";
import type { DemoKind } from "../state/app";
import { useStorageKind } from "../state/storage";
import { sidebarDrawer } from "./sidebar-layout";

interface CreateProjectOptions {
  /** Runs once the new project is open. */
  onCreated?: () => void;
}

const createDialog = createDialogController<CreateProjectOptions>();

/** Asks for the name of a new project; `onCreated` runs once it is open. */
export const openCreateProject = (onCreated?: () => void): void => {
  sidebarDrawer.close();
  void createDialog.open({ payload: { onCreated } });
};

const CreateProjectForm = ({ onCreated }: CreateProjectOptions) => {
  const { t } = useTranslation("start");
  const storage = useStorageKind();
  const [name, setName] = useState("");
  const submit = async () => {
    createDialog.close();
    const created = await run(
      async () => await createProject(name.trim() || t("create.defaultName"))
    );
    if (created) {
      onCreated?.();
    }
  };
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div>
        <DialogTitle>{t("create.title")}</DialogTitle>
        <DialogDescription>
          {t(`create.description.${storage}`)}
        </DialogDescription>
      </div>
      <Field>
        <FieldLabel>{t("create.nameLabel")}</FieldLabel>
        <Input
          autoFocus
          onValueChange={(value: string) => {
            setName(value);
          }}
          placeholder={t("create.defaultName")}
          value={name}
        />
      </Field>
      <div className="flex justify-end gap-2" data-slot="form-actions">
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        <Button data-variant="solid" type="submit">
          {t("common:actions.create")}
        </Button>
      </div>
    </form>
  );
};

/**
 * Asks for a name and nothing else (D-127): where the project is kept is
 * said, and a file on the computer comes with "Als Datei speichern".
 */
export const CreateProjectDialog = () => (
  <Dialog controller={createDialog}>
    <DialogBackdrop />
    <DialogContent<CreateProjectOptions>>
      {(state) => <CreateProjectForm onCreated={state.payload?.onCreated} />}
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
