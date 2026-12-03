import { Button } from "@ui-sdk/react/button";
import type { TFunction } from "i18next";
import {
  ArrowUpRightIcon,
  HardDriveDownloadIcon,
  ShareIcon,
} from "lucide-react";

import { useLocale, useTranslation } from "../i18n";
import { runBackup, useBackupAge } from "../lib/backup-action";
import { formatDay } from "../lib/format-day";
import { useApp } from "../state/app";
import { useBackupStatus } from "../state/backup";
import type { BackupLevel, BackupStatus } from "../state/backup";
import { useProjectStorage, useStoragePersisted } from "../state/storage";
import type { ProjectStorage } from "../state/storage";
import { openExport } from "../state/ui";

const DESKTOP_APP_URL = "https://urahn.app/";

/** A project the browser keeps needs a backup; a folder on disk does not. */
export const needsBackup = (storage: ProjectStorage): boolean =>
  storage === "browser" || storage === "memory";

interface BackupLine {
  level: BackupLevel;
  label: string;
}

const lineOf = (
  status: BackupStatus,
  age: string | null,
  t: TFunction<"transfer">
): string => {
  if (status.level === "urgent") {
    return t("status.never");
  }
  if (status.changes > 0) {
    return t("status.unsaved", { count: status.changes });
  }
  return age === null ? t("status.local") : t("status.safe", { when: age });
};

/**
 * The state of the backup in one line, e.g. "34 changes not backed up";
 * `null` until it is known.
 */
export const useBackupLine = (): BackupLine | null => {
  const { t } = useTranslation("transfer");
  const storage = useProjectStorage();
  const status = useBackupStatus();
  const age = useBackupAge();
  if (storage === "memory") {
    return { label: t("status.volatile"), level: "urgent" };
  }
  return status ? { label: lineOf(status, age, t), level: status.level } : null;
};

const DOT_CLASS: Record<BackupLevel, string> = {
  calm: "bg-muted-foreground/50",
  due: "bg-accent",
  urgent: "bg-warning",
};

export const BackupDot = ({ level }: { level: BackupLevel }) => (
  <span
    aria-hidden="true"
    className={`size-1.5 shrink-0 rounded-full ${DOT_CLASS[level]}`}
  />
);

interface BackupCardProps {
  /** With room to spare: text and actions side by side, and more of it. */
  wide?: boolean;
  /** Called when an action leads away from the card (the export dialog). */
  onLeave?: () => void;
}

/**
 * Where the open project is kept, how old its backup is and the one thing
 * to do about it. Behind the status in the sidebar and on the overview.
 */
export const BackupCard = ({ wide = false, onLeave }: BackupCardProps) => {
  const { t } = useTranslation("transfer");
  const locale = useLocale();
  const storage = useProjectStorage();
  const status = useBackupStatus();
  const onWeb = useApp((state) => state.platform?.kind === "web");
  const persisted = useStoragePersisted();
  const urgent = needsBackup(storage);
  return (
    <div
      className={`flex flex-col gap-4 ${wide ? "md:flex-row md:items-start md:gap-10" : ""}`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="text-muted-foreground flex flex-col gap-1.5 text-sm text-pretty">
          <p>{t(`where.${storage}`)}</p>
          {wide && storage === "browser" && persisted !== null ? (
            <p>{t(persisted ? "where.persisted" : "where.evictable")}</p>
          ) : null}
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{t("backup.last")}</dt>
          <dd>
            {status?.lastBackup
              ? formatDay(status.lastBackup, locale)
              : t("backup.never")}
          </dd>
          {status && status.changes > 0 ? (
            <>
              <dt className="text-muted-foreground">{t("backup.since")}</dt>
              <dd>{t("changes", { count: status.changes })}</dd>
            </>
          ) : null}
        </dl>
      </div>
      <div
        className={`flex min-w-0 flex-col gap-2 ${wide ? "md:w-64 md:shrink-0" : ""}`}
      >
        <Button
          className="w-full"
          data-variant={urgent ? "solid" : undefined}
          onClick={runBackup}
        >
          <HardDriveDownloadIcon aria-hidden="true" />
          {t("backup.action")}
        </Button>
        <p className="text-muted-foreground text-xs text-pretty">
          {t("backup.description")}
        </p>
        <div className="border-border -mx-1 mt-1 flex flex-col border-t pt-2">
          <Button
            className="w-full justify-start"
            data-variant="ghost"
            onClick={() => {
              onLeave?.();
              openExport();
            }}
          >
            <ShareIcon aria-hidden="true" />
            {t("shell:project.export")}
          </Button>
          {onWeb ? (
            <a
              className="text-foreground hover:bg-control-hover flex items-center gap-2 rounded-md px-2 py-1.5 no-underline"
              href={DESKTOP_APP_URL}
              rel="noopener noreferrer"
              target="_blank"
            >
              <ArrowUpRightIcon
                aria-hidden="true"
                className="size-4 shrink-0"
              />
              <span className="flex min-w-0 flex-col leading-tight">
                {t("desktopApp.label")}
                <span className="text-muted-foreground text-xs">
                  {t("desktopApp.hint")}
                </span>
              </span>
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
};
