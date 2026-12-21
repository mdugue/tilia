import { Button } from "@ui-sdk/react/button";
import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import { useState } from "react";

import { useTranslation } from "../i18n";
import { runRename } from "../lib/project-actions";
import { exportFileName, projectName, useApp } from "../state/app";
import { useLinkedFile } from "../state/linked-file";
import { sidebarDrawer } from "./sidebar-layout";

const renameDialog = createDialogController();

/** Asks for a new name of the open project. */
export const openRename = (): void => {
  sidebarDrawer.close();
  void renameDialog.open();
};

const RenameForm = () => {
  const { t } = useTranslation("shell");
  const current = useApp(projectName);
  const { file, problem } = useLinkedFile();
  const [name, setName] = useState(current);
  const next = name.trim();
  // What the file is called afterwards, said before and not after.
  const follows = file?.canRename === true && problem === null;
  const fileHint = follows
    ? t("project.renameFile", {
        name: exportFileName(next || current, "urahn"),
      })
    : t("project.renameKeepsFile", { name: file?.name });
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        renameDialog.close();
        if (next !== "" && next !== current) {
          void runRename(next);
        }
      }}
    >
      <DialogTitle>{t("project.renameTitle")}</DialogTitle>
      <Field>
        <FieldLabel>{t("settings:project.name")}</FieldLabel>
        <Input
          autoFocus
          onFocus={(event) => {
            event.currentTarget.select();
          }}
          onValueChange={(value: string) => {
            setName(value);
          }}
          value={name}
        />
        {file ? (
          <FieldDescription className="break-words">
            {fileHint}
          </FieldDescription>
        ) : null}
      </Field>
      <div className="flex justify-end gap-2" data-slot="form-actions">
        <DialogClose>{t("common:actions.cancel")}</DialogClose>
        <Button data-variant="solid" type="submit">
          {t("project.renameAction")}
        </Button>
      </div>
    </form>
  );
};

/** Gives the open project, and the file it is kept in, another name (D-136). */
export const RenameDialog = () => (
  <Dialog controller={renameDialog}>
    <DialogBackdrop />
    <DialogContent>
      <RenameForm />
    </DialogContent>
  </Dialog>
);
