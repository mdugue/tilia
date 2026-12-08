import { Button } from "@ui-sdk/react/button";
import type { TFunction } from "i18next";
import {
  ArrowUpRightIcon,
  FileCheckIcon,
  HardDriveDownloadIcon,
  ShareIcon,
} from "lucide-react";

import { useLocale, useTranslation } from "../i18n";
import { runBackup, runLinkFile, useBackupAge } from "../lib/backup-action";
import { formatDay } from "../lib/format-day";
import { run } from "../lib/run";
import { useApp } from "../state/app";
import { useBackupStatus, useLastBackup } from "../state/backup";
import type { BackupLevel, BackupStatus } from "../state/backup";
import {
  allowLinkedFile,
  overwriteLinkedFile,
  retryLinkedFile,
  useCanLinkFiles,
  useLinkedFile,
} from "../state/linked-file";
import type { LinkProblem } from "../state/linked-file";
import { retryProjectWrites, useProjectWrites } from "../state/project-writes";
import {
  needsBackup,
  useProjectStorage,
  useStoragePersisted,
} from "../state/storage";
import { openExport } from "../state/ui";

const DESKTOP_APP_URL = "https://urahn.app/";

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

const fileLine = (
  name: string,
  problem: LinkProblem | null,
  pending: boolean,
  t: TFunction<"transfer">
): BackupLine => {
  if (problem) {
    return { label: t(`file.problem.${problem}.line`), level: "urgent" };
  }
  return {
    label: t(pending ? "status.fileSaving" : "status.file", { name }),
    level: "calm",
  };
};

/**
 * The state of the backup in one line, e.g. "34 changes not backed up";
 * `null` until it is known.
 */
export const useBackupLine = (): BackupLine | null => {
  const { t } = useTranslation("transfer");
  const storage = useProjectStorage();
  const link = useLinkedFile();
  // Only a project the browser alone keeps has something to count.
  const status = useBackupStatus(storage === "browser" && !link.file);
  const age = useBackupAge();
  const folderProblem = useProjectWrites((state) => state.problem);
  if (folderProblem) {
    return {
      label: t(`folder.problem.${folderProblem}.line`),
      level: "urgent",
    };
  }
  if (link.file) {
    return fileLine(link.file.name, link.problem, link.pending, t);
  }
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

const SOLVE: Record<LinkProblem, () => Promise<void>> = {
  "changed-outside": overwriteLinkedFile,
  failed: retryLinkedFile,
  missing: runLinkFile,
  "not-allowed": allowLinkedFile,
};

/** What is in the way, in a sentence, and the one way out. */
const WayOut = ({
  text,
  action,
  solve,
}: {
  text: string;
  action: string;
  solve: () => Promise<void>;
}) => (
  <div className="flex flex-col gap-2">
    <p className="text-sm text-pretty">{text}</p>
    <Button
      className="w-full"
      data-variant="solid"
      onClick={async () => {
        await run(solve);
      }}
    >
      {action}
    </Button>
  </div>
);

/** What keeps the project from reaching its file or folder on the computer. */
const WriteProblem = () => {
  const { t } = useTranslation("transfer");
  const { file, problem } = useLinkedFile();
  const folderProblem = useProjectWrites((state) => state.problem);
  if (folderProblem) {
    return (
      <WayOut
        action={t(`folder.problem.${folderProblem}.action`)}
        solve={retryProjectWrites}
        text={t(`folder.problem.${folderProblem}.text`)}
      />
    );
  }
  if (file && problem) {
    return (
      <WayOut
        action={t(`file.problem.${problem}.action`)}
        solve={SOLVE[problem]}
        text={t(`file.problem.${problem}.text`, { name: file.name })}
      />
    );
  }
  return null;
};

/** Where the project is kept and how far its backup is behind. */
const Kept = ({ wide }: { wide: boolean }) => {
  const { t } = useTranslation("transfer");
  const locale = useLocale();
  const storage = useProjectStorage();
  const status = useBackupStatus();
  // Known at once, where the count of changes has to be read first.
  const lastBackup = useLastBackup();
  const persisted = useStoragePersisted();
  const { file, problem } = useLinkedFile();
  const promised =
    wide && storage === "browser" && file === null ? persisted : null;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <div className="text-muted-foreground flex flex-col gap-1.5 text-sm text-pretty">
        <p>
          {file ? t("where.file", { name: file.name }) : t(`where.${storage}`)}
        </p>
        {promised === null ? null : (
          <p>{t(promised ? "where.persisted" : "where.evictable")}</p>
        )}
      </div>
      {/* A file that is kept up to date has nothing to count. */}
      <dl
        className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm"
        hidden={file !== null && problem === null}
      >
        <dt className="text-muted-foreground">{t("backup.last")}</dt>
        <dd>
          {lastBackup ? formatDay(lastBackup, locale) : t("backup.never")}
        </dd>
        {status && status.changes > 0 ? (
          <>
            <dt className="text-muted-foreground">{t("backup.since")}</dt>
            <dd>{t("changes", { count: status.changes })}</dd>
          </>
        ) : null}
      </dl>
    </div>
  );
};

/** The quieter ways: export, a file on the computer, the desktop app. */
const Further = ({ onLeave }: { onLeave?: () => void }) => {
  const { t } = useTranslation("transfer");
  const storage = useProjectStorage();
  const onWeb = useApp((state) => state.platform?.kind === "web");
  const linked = useLinkedFile((state) => state.file !== null);
  const canLink = useCanLinkFiles() && storage === "browser" && !linked;
  return (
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
      {canLink ? (
        <Button
          className="w-full justify-start"
          data-variant="ghost"
          onClick={runLinkFile}
        >
          <FileCheckIcon aria-hidden="true" />
          {t("file.link")}
        </Button>
      ) : null}
      {onWeb ? (
        <a
          className="text-foreground hover:bg-control-hover flex items-center gap-2 rounded-md px-2 py-1.5 no-underline"
          href={DESKTOP_APP_URL}
          rel="noopener noreferrer"
          target="_blank"
        >
          <ArrowUpRightIcon aria-hidden="true" className="size-4 shrink-0" />
          <span className="flex min-w-0 flex-col leading-tight">
            {t("desktopApp.label")}
            <span className="text-muted-foreground text-xs">
              {t("desktopApp.hint")}
            </span>
          </span>
        </a>
      ) : null}
    </div>
  );
};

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
  const storage = useProjectStorage();
  const file = useLinkedFile((state) => state.file);
  const urgent = needsBackup(storage) && file === null;
  return (
    <div
      className={`flex flex-col gap-4 ${wide ? "md:flex-row md:items-start md:gap-10" : ""}`}
    >
      <Kept wide={wide} />
      <div
        className={`flex min-w-0 flex-col gap-2 ${wide ? "md:w-64 md:shrink-0" : ""}`}
      >
        <WriteProblem />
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
        <Further onLeave={onLeave} />
      </div>
    </div>
  );
};
