import { toast } from "@ui-sdk/react/toast";
import { useSyncExternalStore } from "react";

import { i18n, useLocale } from "../i18n";
import { useApp } from "../state/app";
import {
  backupProject,
  readBackupStatus,
  useLastBackup,
} from "../state/backup";
import { linkProjectFile, useLinkedFile } from "../state/linked-file";
import { needsBackup, projectStorageOf } from "../state/storage";
import { MINUTE_MS, relativeTime } from "./relative-time";
import { run } from "./run";

/**
 * Saves a project file and confirms it; silent when the user cancels. Beside
 * a project file of its own, the backup carries the day in its name.
 */
export const runBackup = async (): Promise<boolean> => {
  const dated = useLinkedFile.getState().file !== null;
  const saved =
    (await run(async () => await backupProject({ dated }))) === true;
  if (saved) {
    toast.success(i18n.t("transfer:backup.done"));
  }
  return saved;
};

/** Chooses a file on the computer for the open project and confirms it. */
export const runLinkFile = async (): Promise<void> => {
  const linked = await run(linkProjectFile);
  const { file, problem } = useLinkedFile.getState();
  const name = file?.name;
  // A file that could not be written says so in the card instead.
  if (linked && name && problem === null) {
    toast.success(i18n.t("transfer:file.linked", { name }));
  }
};

/**
 * Confirms that an edit was saved. Once a backup is due for a project the
 * browser keeps, the same toast says so and offers it: a reminder at the
 * end of a piece of work, never in the middle of one.
 */
export const announceSaved = async (): Promise<void> => {
  const saved = i18n.t("common:feedback.saved");
  const link = useLinkedFile.getState();
  const onDisk =
    !needsBackup(projectStorageOf(useApp.getState())) ||
    (link.file !== null && link.problem === null);
  // The edit is saved whether or not its backup can be counted.
  const status = onDisk ? null : await readBackupStatus().catch(() => null);
  if (!status || status.level === "calm") {
    toast.success(saved);
    return;
  }
  toast.success(saved, {
    action: {
      label: i18n.t("transfer:backup.remindAction"),
      onAction: runBackup,
    },
    description: i18n.t("transfer:backup.remind", { count: status.changes }),
  });
};

const everyMinute = (onTick: () => void): (() => void) => {
  const timer = setInterval(onTick, MINUTE_MS);
  return () => {
    clearInterval(timer);
  };
};

const currentMinute = (): number =>
  Math.floor(Date.now() / MINUTE_MS) * MINUTE_MS;

/** "3 days ago" for the last project file saved here; `null` if none. */
export const useBackupAge = (): string | null => {
  const locale = useLocale();
  const last = useLastBackup();
  const minute = useSyncExternalStore(everyMinute, currentMinute);
  // A file saved a moment ago is never in the future.
  return last === null
    ? null
    : relativeTime(last, Math.max(minute, last), locale);
};
