import { toast } from "@ui-sdk/react/toast";
import { useSyncExternalStore } from "react";

import { i18n, useLocale } from "../i18n";
import { relativeTime } from "../lib/relative-time";
import { run } from "../lib/run";
import { backupProject, useLastBackup } from "../state/backup";

/** Saves a project file and confirms it; silent when the user cancels. */
export const runBackup = async (): Promise<void> => {
  const saved = await run(backupProject);
  if (saved) {
    toast.success(i18n.t("transfer:backup.done"));
  }
};

const MINUTE_MS = 60_000;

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
