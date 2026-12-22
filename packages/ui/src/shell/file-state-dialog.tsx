import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import type { TFunction } from "i18next";

import { useLocale, useTranslation } from "../i18n";
import type { Locale } from "../i18n";
import { formatDay } from "../lib/format-day";

/** What becomes of a project file that went on apart from the project here. */
export type FileStateAnswer = "copy" | "merge" | "keep";

export interface FileStateQuestion {
  /** The file's name. */
  file: string;
  /** The project here that holds the file's tree. */
  project: string;
  /** When the file was written (`exportedAt`), if known. */
  writtenAt: string | null;
}

const fileState = createDialogController<FileStateQuestion, FileStateAnswer>();

/**
 * Asks what becomes of a project file that went on apart from the open
 * project; closing the dialog keeps the project as it is.
 */
export const askFileState = async (
  question: FileStateQuestion
): Promise<FileStateAnswer> => {
  const { returnValue } = await fileState.open({ payload: question });
  return returnValue ?? "keep";
};

const textOf = (
  question: FileStateQuestion,
  t: TFunction<"transfer">,
  locale: Locale
): string => {
  const params = { project: question.project };
  if (question.writtenAt === null) {
    return t("fileState.apart.textUndated", params);
  }
  return t("fileState.apart.text", {
    ...params,
    date: formatDay(question.writtenAt, locale),
  });
};

/** The buttons, the main one last: importing keeps both. */
const Actions = () => {
  const { t } = useTranslation("transfer");
  return (
    <>
      <DialogClose value="copy">{t("fileState.copy")}</DialogClose>
      <DialogClose value="keep">{t("fileState.stay")}</DialogClose>
      <DialogClose data-variant="solid" value="merge">
        {t("fileState.merge")}
      </DialogClose>
    </>
  );
};

/**
 * A project file of a tree that is open here, which went on apart from the
 * project since they parted (D-119, D-127): the one case that asks.
 */
export const FileStateDialog = () => {
  const { t } = useTranslation("transfer");
  const locale = useLocale();
  return (
    <Dialog controller={fileState}>
      <DialogBackdrop />
      <DialogContent<FileStateQuestion>>
        {({ payload }) =>
          payload ? (
            <>
              <div data-slot="stack">
                <DialogTitle>
                  {t("fileState.apart.title", { name: payload.file })}
                </DialogTitle>
                <DialogDescription>
                  {textOf(payload, t, locale)}
                </DialogDescription>
              </div>
              <div
                className="flex flex-wrap justify-end gap-2"
                data-slot="form-actions"
              >
                <Actions />
              </div>
            </>
          ) : null
        }
      </DialogContent>
    </Dialog>
  );
};
