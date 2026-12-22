import { Button } from "@ui-sdk/react/button";
import type { TFunction } from "i18next";
import {
  ArrowUpRightIcon,
  FileCheckIcon,
  FolderInputIcon,
  HardDriveDownloadIcon,
  ShareIcon,
} from "lucide-react";
import type { ReactNode } from "react";

import { useLocale, useTranslation } from "../i18n";
import { runLinkFile, runSave, useBackupAge } from "../lib/backup-action";
import { formatDay } from "../lib/format-day";
import { run } from "../lib/run";
import { openExport } from "../shell/export-dialog";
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
import { loadLinkedFile } from "../state/opening";
import { retryProjectWrites, useProjectWrites } from "../state/project-writes";
import {
  needsBackup,
  useProjectStorage,
  useStoragePersisted,
} from "../state/storage";

const DESKTOP_APP_URL = "https://urahn.app/";

export interface BackupLine {
  level: BackupLevel;
  label: string;
  /** The file that is kept up to date, while nothing is in the way. */
  file?: { name: string; pending: boolean };
  /** What tells one place the project is kept in from another. */
  place: string;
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
    return {
      label: t(`file.problem.${problem}.line`),
      level: "urgent",
      place: name,
    };
  }
  return {
    label: t(pending ? "status.fileSaving" : "status.file", { name }),
    level: "calm",
    place: name,
    file: { name, pending },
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
      place: storage,
    };
  }
  if (link.file) {
    return fileLine(link.file.name, link.problem, link.pending, t);
  }
  if (storage === "memory") {
    return { label: t("status.volatile"), level: "urgent", place: storage };
  }
  return status
    ? { label: lineOf(status, age, t), level: status.level, place: storage }
    : null;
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

const SOLVE: Record<LinkProblem, () => Promise<unknown>> = {
  "changed-outside": overwriteLinkedFile,
  failed: retryLinkedFile,
  missing: runLinkFile,
  "not-allowed": allowLinkedFile,
};

/**
 * What is in the way, in a sentence, and the way out; a file changed
 * outside has a second one, its own state.
 */
const WayOut = ({
  text,
  action,
  solve,
  other,
}: {
  text: string;
  action: string;
  solve: () => Promise<unknown>;
  other?: { action: string; solve: () => Promise<unknown> };
}) => (
  <div className="flex flex-col gap-2">
    <p className="text-sm text-pretty">{text}</p>
    {other ? (
      <Button
        className="w-full"
        onClick={async () => {
          await run(other.solve);
        }}
      >
        {other.action}
      </Button>
    ) : null}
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

/** Whether something keeps the project from its file or folder. */
const useWriteBlocked = (): boolean => {
  const blockedFile = useLinkedFile(
    (state) => state.file !== null && state.problem !== null
  );
  const folderProblem = useProjectWrites((state) => state.problem);
  return blockedFile || folderProblem !== null;
};

/** Whether the project is in a file that Urahn keeps up to date. */
export const useKeptInFile = (): boolean =>
  useLinkedFile((state) => state.file !== null && state.problem === null);

/**
 * The one button that saves the project as a file (D-127), with what it
 * does in a sentence; nothing where a file is kept up to date already.
 */
const SaveButton = ({
  className,
  withDescription = false,
}: {
  className?: string;
  withDescription?: boolean;
}) => {
  const { t } = useTranslation("transfer");
  const storage = useProjectStorage();
  const inPlace = useCanLinkFiles();
  const kept = useKeptInFile();
  if (kept) {
    return null;
  }
  return (
    <>
      <Button
        className={className}
        data-variant={needsBackup(storage) ? "solid" : undefined}
        onClick={runSave}
      >
        <HardDriveDownloadIcon aria-hidden="true" />
        {t("backup.action")}
      </Button>
      {withDescription ? (
        <p className="text-muted-foreground text-xs text-pretty">
          {t(inPlace ? "backup.descriptionInPlace" : "backup.description")}
        </p>
      ) : null}
    </>
  );
};

/**
 * After a file was read in: where its project is now, with the way to a
 * file of its own. Nothing where the app keeps it in a folder already.
 */
export const KeepReadIn = () => {
  const { t } = useTranslation("transfer");
  const kept = useKeptInFile();
  if (!needsBackup(useProjectStorage()) || kept) {
    return null;
  }
  return (
    <div className="border-border flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center">
      <p className="min-w-0 flex-1 text-sm text-pretty">
        {t("report.keptHere")}
      </p>
      <Button className="shrink-0" onClick={runSave}>
        <HardDriveDownloadIcon aria-hidden="true" />
        {t("backup.action")}
      </Button>
    </div>
  );
};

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
        other={
          problem === "changed-outside"
            ? {
                action: t("file.problem.changed-outside.load"),
                solve: loadLinkedFile,
              }
            : undefined
        }
        solve={SOLVE[problem]}
        text={t(`file.problem.${problem}.text`, { name: file.name })}
      />
    );
  }
  return null;
};

/** Where the project is kept and how far its backup is behind. */
const Kept = () => {
  const { t } = useTranslation("transfer");
  const locale = useLocale();
  const storage = useProjectStorage();
  const status = useBackupStatus();
  // Known at once, where the count of changes has to be read first.
  const lastBackup = useLastBackup();
  const persisted = useStoragePersisted();
  const { file, problem } = useLinkedFile();
  const promised = storage === "browser" && file === null ? persisted : null;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <div className="text-muted-foreground flex flex-col gap-1.5 text-sm text-pretty">
        {file ? (
          <p className="text-foreground flex items-start gap-2 font-medium">
            <FileCheckIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            <span className="min-w-0 break-words">{file.name}</span>
          </p>
        ) : null}
        {file && problem !== null ? null : (
          <p>{t(file ? "where.fileKept" : `where.${storage}`)}</p>
        )}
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

/** The quieter ways: another place, export and the desktop app. */
const Further = ({ onLeave }: { onLeave?: () => void }) => {
  const { t } = useTranslation("transfer");
  const onWeb = useApp((state) => state.platform?.kind === "web");
  const kept = useKeptInFile();
  return (
    <div className="border-border -mx-1 mt-1 flex flex-col border-t pt-2">
      {kept ? (
        <Button
          className="w-full justify-start"
          data-variant="ghost"
          onClick={runLinkFile}
        >
          <FolderInputIcon aria-hidden="true" />
          <span className="flex min-w-0 flex-col items-start leading-tight">
            {t("shell:project.move")}
            <span className="text-muted-foreground text-xs font-normal">
              {t("file.moveHint")}
            </span>
          </span>
        </Button>
      ) : null}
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
  /** Called when an action leads away from the card (the export dialog). */
  onLeave?: () => void;
}

/**
 * Where the open project is kept, how old its backup is and the one thing
 * to do about it, behind the status in the sidebar.
 */
export const BackupCard = ({ onLeave }: BackupCardProps) => {
  const blocked = useWriteBlocked();
  return (
    <div className="flex flex-col gap-4">
      <Kept />
      <div className="flex min-w-0 flex-col gap-2">
        <WriteProblem />
        {blocked ? null : <SaveButton className="w-full" withDescription />}
        <Further onLeave={onLeave} />
      </div>
    </div>
  );
};

/** A quiet text link under the strip, for the ways besides the backup. */
const StripLink = ({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick: () => void;
}) => (
  <button
    className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5"
    onClick={onClick}
    type="button"
  >
    {children}
  </button>
);

/**
 * The project's keeping on the overview, in one quiet strip: how it stands,
 * what that means in a sentence, the backup button, and the other ways as
 * links under it. Whatever stands in the way of writing takes its place,
 * with its one way out.
 */
export const BackupStrip = () => {
  const { t } = useTranslation("transfer");
  const line = useBackupLine();
  const storage = useProjectStorage();
  const file = useLinkedFile((state) => state.file);
  const blocked = useWriteBlocked();
  const onWeb = useApp((state) => state.platform?.kind === "web");
  // A folder (on the computer, or the desktop app's) has no backup age to
  // tell: where it lies is then the whole state.
  const state = line ?? { label: t(`where.${storage}`), level: "calm" };
  let detail: string | null = line ? t(`where.${storage}`) : null;
  if (file) {
    // The label above already names the file.
    detail = t("where.fileKept");
  } else if (storage === "browser") {
    detail = t("where.browserRisk");
  }
  return (
    <section
      aria-label={t("settings:storage.section")}
      className="flex flex-col gap-3"
      data-slot="backup-strip"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
        <div className="flex min-w-0 flex-1 items-start">
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="flex items-center gap-2 text-sm font-medium">
              <BackupDot level={state.level} />
              {state.label}
            </p>
            {blocked || !detail ? null : (
              <p className="text-muted-foreground ps-3.5 text-sm text-pretty">
                {detail}
              </p>
            )}
          </div>
        </div>
        {blocked ? null : <SaveButton className="shrink-0" />}
      </div>
      {blocked ? <WriteProblem /> : null}
      <div className="flex flex-wrap gap-x-5 gap-y-1 ps-3.5 text-xs">
        <StripLink onClick={openExport}>
          <ShareIcon aria-hidden="true" className="size-3.5" />
          {t("shell:project.export")}
        </StripLink>
        {onWeb ? (
          <a
            className="group inline-flex"
            href={DESKTOP_APP_URL}
            rel="noopener noreferrer"
            target="_blank"
          >
            {/* The link takes its colour from here: links inherit theirs. */}
            <span className="text-muted-foreground group-hover:text-foreground inline-flex items-center gap-1.5">
              <ArrowUpRightIcon aria-hidden="true" className="size-3.5" />
              {t("desktopApp.label")}
            </span>
          </a>
        ) : null}
      </div>
    </section>
  );
};
