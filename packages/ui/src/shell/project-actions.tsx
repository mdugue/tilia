import { Button } from "@ui-sdk/react/button";
import {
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
import {
  chooseProjectFile,
  linkFile,
  useCanLinkFiles,
} from "../state/linked-file";
import { useStorageKind } from "../state/storage";

interface CreateProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Runs once the new project is open. */
  onCreated?: () => void;
}

/** Asks for a name and says where the new project will be kept. */
export const CreateProjectDialog = ({
  open,
  onOpenChange,
  onCreated,
}: CreateProjectDialogProps) => {
  const { t } = useTranslation("start");
  const storage = useStorageKind();
  const [name, setName] = useState("");
  // A project the browser can keep gets a file on the computer as well,
  // unless the user says otherwise.
  const withFile = useCanLinkFiles();
  const submit = async (toFile: boolean) => {
    const chosen = name.trim() || t("create.defaultName");
    // The place comes first: cancelling the system dialog creates nothing.
    const choice = toFile
      ? await run(async () => await chooseProjectFile(chosen))
      : null;
    if (toFile && !choice) {
      return;
    }
    onOpenChange(false);
    const created = await run(async () => {
      await createProject(chosen);
      return true;
    });
    if (!created) {
      // The save dialog has already put an empty file at the chosen place.
      await choice?.discard();
      return;
    }
    setName("");
    onCreated?.();
    // The project is there by now: a file that cannot be tied to it says so
    // without the project counting as not created.
    if (choice) {
      await run(async () => {
        await linkFile(choice);
      });
    }
  };
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogBackdrop />
      <DialogContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(withFile);
          }}
        >
          <div>
            <DialogTitle>{t("create.title")}</DialogTitle>
            <DialogDescription>
              {withFile
                ? `${t("create.description.file")} ${t("create.fileHint")}`
                : t(`create.description.${storage}`)}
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
            {withFile ? (
              <Button
                onClick={() => {
                  void submit(false);
                }}
              >
                {t("create.browserOnly")}
              </Button>
            ) : null}
            <Button data-variant="solid" type="submit">
              {withFile ? t("create.chooseFile") : t("common:actions.create")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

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
    const loaded = await run(async () => {
      await loadDemoProject(kind, setProgress);
      return true;
    });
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
