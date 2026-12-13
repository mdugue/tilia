import {
  createDialogController,
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import type { FileStateRelation } from "@urahn/core";
import type { TFunction } from "i18next";

import { useLocale, useTranslation } from "../i18n";
import type { Locale } from "../i18n";
import { formatDay } from "../lib/format-day";

/** What becomes of the state of a project file whose tree is open here. */
export type FileStateAnswer = "take" | "copy" | "merge" | "keep";

export interface FileStateQuestion {
  /** The file's name. */
  file: string;
  /** The project here that holds the file's tree. */
  project: string;
  relation: Exclude<FileStateRelation, "same">;
  /** When the file was written (`exportedAt`), if known. */
  writtenAt: string | null;
  /** Whether the file can be merged into the project (not where it is ahead). */
  canMerge: boolean;
}

const fileState = createDialogController<FileStateQuestion, FileStateAnswer>();

/**
 * Asks what becomes of a project file's state that differs from the open
 * project's; closing the dialog keeps the project as it is.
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
    return t(`fileState.${question.relation}.textUndated`, params);
  }
  return t(`fileState.${question.relation}.text`, {
    ...params,
    date: formatDay(question.writtenAt, locale),
  });
};

/** The buttons, the main one last: what most people want here. */
const Actions = ({ question }: { question: FileStateQuestion }) => {
  const { t } = useTranslation("transfer");
  if (question.relation === "newer") {
    return (
      <>
        <DialogClose value="keep">{t("fileState.keep")}</DialogClose>
        <DialogClose data-variant="solid" value="take">
          {t("fileState.take")}
        </DialogClose>
      </>
    );
  }
  const merge = question.canMerge ? (
    <DialogClose
      data-variant={question.relation === "apart" ? "solid" : undefined}
      value="merge"
    >
      {t("fileState.merge")}
    </DialogClose>
  ) : null;
  // Where both went on, merging is what keeps both; else the project stays.
  const stayMain = question.relation === "older" || !question.canMerge;
  return (
    <>
      <DialogClose value="copy">{t("fileState.copy")}</DialogClose>
      {question.relation === "older" ? merge : null}
      <DialogClose data-variant={stayMain ? "solid" : undefined} value="keep">
        {t("fileState.stay")}
      </DialogClose>
      {question.relation === "apart" ? merge : null}
    </>
  );
};

/**
 * A project file of a tree that is open here, with another state than the
 * project (D-119): newer, older, or both went on since they parted.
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
                  {t(`fileState.${payload.relation}.title`, {
                    name: payload.file,
                  })}
                </DialogTitle>
                <DialogDescription>
                  {textOf(payload, t, locale)}
                </DialogDescription>
              </div>
              <div
                className="flex flex-wrap justify-end gap-2"
                data-slot="form-actions"
              >
                <Actions question={payload} />
              </div>
            </>
          ) : null
        }
      </DialogContent>
    </Dialog>
  );
};
