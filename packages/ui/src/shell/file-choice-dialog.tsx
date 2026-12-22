import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";

import { useTranslation } from "../i18n";

/** What a file dropped while a tree is open is meant for. */
type FileChoice = "merge" | "project";

interface DroppedFile {
  name: string;
  /** The open project, which the file can be imported into. */
  project: string;
}

const fileChoice = createDialogController<DroppedFile, FileChoice>();

/** Asks what a dropped file is meant for; undefined when cancelled. */
export const openFileChoice = async (
  file: DroppedFile
): Promise<FileChoice | undefined> => {
  const { returnValue } = await fileChoice.open({ payload: file });
  return returnValue;
};

/**
 * A family file dropped while a tree is open: a project of its own, or
 * imported into this tree (D-140). Cancel does nothing.
 */
export const FileChoiceDialog = () => {
  const { t } = useTranslation("transfer");
  return (
    <Dialog controller={fileChoice}>
      <DialogBackdrop />
      <DialogContent<DroppedFile>>
        {(state) => (
          <>
            <div data-slot="stack">
              <DialogTitle>
                {t("merge.choice.title", { name: state.payload?.name ?? "" })}
              </DialogTitle>
              <DialogDescription>
                {t("merge.choice.description", {
                  project: state.payload?.project ?? "",
                })}
              </DialogDescription>
            </div>
            <div
              className="flex flex-wrap justify-end gap-2"
              data-slot="form-actions"
            >
              <DialogClose>{t("common:actions.cancel")}</DialogClose>
              <DialogClose value="project">
                {t("merge.choice.project")}
              </DialogClose>
              <DialogClose data-variant="solid" value="merge">
                {t("merge.choice.merge")}
              </DialogClose>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
