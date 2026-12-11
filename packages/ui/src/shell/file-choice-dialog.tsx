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

/** How a file that comes while a tree is open is opened. */
type FileChoice = "merge" | "project";

const fileChoice = createDialogController<{ name: string }, FileChoice>();

/** Asks how a file is opened; undefined when cancelled. */
export const openFileChoice = async (
  name: string
): Promise<FileChoice | undefined> => {
  const { returnValue } = await fileChoice.open({ payload: { name } });
  return returnValue;
};

/**
 * A family file opened while a tree is open: a project of its own, or
 * merged into this tree (D-106). Cancel opens nothing.
 */
export const FileChoiceDialog = () => {
  const { t } = useTranslation("transfer");
  return (
    <Dialog controller={fileChoice}>
      <DialogBackdrop />
      <DialogContent<{ name: string }>>
        {(state) => (
          <>
            <div data-slot="stack">
              <DialogTitle>
                {t("merge.choice.title", { name: state.payload?.name ?? "" })}
              </DialogTitle>
              <DialogDescription>
                {t("merge.choice.description")}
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
