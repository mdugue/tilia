import { toast } from "@ui-sdk/react/toast";
import { useSyncExternalStore } from "react";

import { i18n, useLocale } from "../i18n";
import { useApp } from "../state/app";
import {
  backupProject,
  readBackupStatus,
  useLastBackup,
} from "../state/backup";
import {
  allowLinkedFile,
  linkProjectFile,
  retryLinkedFile,
  useLinkedFile,
} from "../state/linked-file";
import { needsBackup, projectStorageOf, storageKindOf } from "../state/storage";
import { MINUTE_MS, relativeTime } from "./relative-time";
import { run } from "./run";

/**
 * Saves a project file and confirms it; silent when the user cancels. Beside
 * a project file of its own, the backup carries the day in its name.
 */
const runBackup = async (): Promise<boolean> => {
  const dated = useLinkedFile.getState().file !== null;
  const saved =
    (await run(async () => await backupProject({ dated }))) === true;
  if (saved) {
    toast.success(i18n.t("transfer:backup.done"));
  }
  return saved;
};

/** Long enough to read that there are two files now. */
const LEFT_BEHIND_MS = 10_000;

/**
 * Chooses a file on the computer for the open project and confirms it.
 * False when cancelled.
 */
export const runLinkFile = async (): Promise<boolean> => {
  const linked = await run(linkProjectFile);
  const { file, problem } = useLinkedFile.getState();
  // A file that could not be written says so in the card instead.
  if (linked && file && problem === null) {
    const { leftBehind } = linked;
    const title = i18n.t("transfer:file.linked", { name: file.name });
    if (leftBehind === null) {
      toast.success(title);
    } else {
      toast.success(title, {
        description: i18n.t("transfer:file.leftBehind", { name: leftBehind }),
        duration: LEFT_BEHIND_MS,
      });
    }
  }
  return Boolean(linked);
};

/**
 * Whether "Als Datei speichern" ties the project to one file that Urahn
 * keeps up to date from then on (D-62), rather than writing a copy: where
 * the browser hands out the file's place and keeps the project itself.
 */
export const savesInPlace = (): boolean => {
  const { platform } = useApp.getState();
  return (
    platform?.linkedFiles !== undefined && storageKindOf(platform) === "browser"
  );
};

/**
 * The one way to save the open project as a file (D-127). Where the browser
 * keeps the project and hands out the file's place, the first time asks for
 * the place and the file is kept up to date from then on; a file kept so is
 * written at once. Everywhere else, or beside a file changed outside, a
 * copy of the whole project is saved. False when cancelled.
 */
export const runSave = async (): Promise<boolean> => {
  if (!savesInPlace()) {
    return await runBackup();
  }
  const { file, problem } = useLinkedFile.getState();
  if (!file || problem === "missing") {
    return await runLinkFile();
  }
  if (problem === "changed-outside") {
    // Which state wins is the card's question; a copy loses nothing.
    return await runBackup();
  }
  await run(problem === "not-allowed" ? allowLinkedFile : retryLinkedFile);
  const after = useLinkedFile.getState();
  if (after.file && after.problem === null) {
    toast.success(i18n.t("transfer:file.saved", { name: after.file.name }));
    return true;
  }
  return false;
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
      onAction: runSave,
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
