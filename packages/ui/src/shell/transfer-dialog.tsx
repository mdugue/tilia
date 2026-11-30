import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import {
  DownloadIcon,
  FileArchiveIcon,
  FileTextIcon,
  FileUpIcon,
  PackageIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import { useTranslation } from "../i18n";
import { runBackup, useBackupAge } from "../lib/backup-action";
import { run } from "../lib/run";
import { exportProject, pickAndImport, useApp } from "../state/app";
import type { ExportKind } from "../state/app";
import { openTransfer, useUi } from "../state/ui";

/** Exchange formats, the one most programs read first. */
const EXCHANGE_FORMATS: {
  kind: Exclude<ExportKind, "tilia">;
  key: "gedcom7" | "gedzip" | "gedcom551";
  icon: LucideIcon;
}[] = [
  { icon: FileTextIcon, key: "gedcom7", kind: "gedcom-7.0" },
  { icon: FileArchiveIcon, key: "gedzip", kind: "gedzip" },
  { icon: FileTextIcon, key: "gedcom551", kind: "gedcom-5.5.1" },
];

const COUNT_KEYS = [
  "persons",
  "families",
  "events",
  "places",
  "sources",
  "citations",
  "repositories",
  "notes",
  "media",
] as const;

const MAX_WARNINGS = 30;

/** Summary shown once after a GEDCOM / GEDZIP import. */
export const ImportReportDialog = () => {
  const { t } = useTranslation("transfer");
  const report = useApp((state) => state.lastImport);
  const preserved = Object.values(report?.preservedTags ?? {}).reduce(
    (sum, count) => sum + count,
    0
  );
  return (
    <Dialog
      onOpenChange={(open: boolean) => {
        if (!open) {
          useApp.setState({ lastImport: null });
        }
      }}
      open={report !== null}
    >
      <DialogBackdrop />
      <DialogContent>
        {report ? (
          <div className="flex flex-col gap-4">
            <div>
              <DialogTitle>{t("report.title")}</DialogTitle>
              <DialogDescription>
                {t("report.format", {
                  encoding: report.encoding,
                  version: report.rawVersion ?? report.version,
                })}
              </DialogDescription>
            </div>
            <dl className="grid grid-cols-3 gap-2">
              {COUNT_KEYS.map((key) => (
                <div
                  className="border-border rounded-md border px-3 py-2"
                  key={key}
                >
                  <dd className="text-lg font-semibold tabular-nums">
                    {report.counts[key]}
                  </dd>
                  <dt className="text-muted-foreground text-xs">
                    {t(`report.counts.${key}`)}
                  </dt>
                </div>
              ))}
            </dl>
            {preserved > 0 ? (
              <p className="text-muted-foreground text-sm">
                {t("report.preserved", { count: preserved })}
              </p>
            ) : null}
            {report.warnings.length > 0 ? (
              <details className="text-sm">
                <summary className="cursor-default font-medium">
                  {t("report.warnings", { count: report.warnings.length })}
                </summary>
                <ul className="tilia-scroll text-muted-foreground mt-2 flex max-h-40 list-disc flex-col gap-1 ps-5">
                  {report.warnings
                    .slice(0, MAX_WARNINGS)
                    .map((warning, index) => (
                      <li key={`${warning.line ?? 0}-${index}`}>
                        {warning.line ? `${warning.line}: ` : ""}
                        {warning.message}
                      </li>
                    ))}
                </ul>
              </details>
            ) : null}
            <div className="flex justify-end">
              <DialogClose data-variant="solid">
                {t("common:actions.close")}
              </DialogClose>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};

interface FormatButtonProps {
  icon: LucideIcon;
  title: string;
  description: string;
  solid?: boolean;
  onSelect: () => Promise<void>;
}

/** A whole row to press: the format, when to use it, and the download. */
const FormatButton = ({
  icon: Icon,
  title,
  description,
  solid = false,
  onSelect,
}: FormatButtonProps) => (
  <Button
    className="h-auto w-full items-center justify-start gap-3 px-3 py-2.5 text-left whitespace-normal"
    data-variant={solid ? "solid" : undefined}
    onClick={onSelect}
  >
    <Icon aria-hidden="true" className="size-5 shrink-0" />
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="font-medium">{title}</span>
      <span className="text-xs font-normal opacity-75">{description}</span>
    </span>
    <DownloadIcon aria-hidden="true" className="size-4 shrink-0" />
  </Button>
);

const TransferSection = ({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-2.5">
    <div>
      <h3 className="font-display text-base font-semibold">{title}</h3>
      <p className="text-muted-foreground text-sm text-pretty">{description}</p>
    </div>
    {children}
  </section>
);

/**
 * Three separate jobs in one place: back the project up as a project file,
 * export it for other programs, or import a file as a new project.
 */
export const TransferDialog = () => {
  const { t } = useTranslation("transfer");
  const open = useUi((state) => state.transferOpen);
  const backupAge = useBackupAge();
  const backupStatus =
    backupAge === null
      ? t("backup.never")
      : t("backup.last", { when: backupAge });
  const [excludeLiving, setExcludeLiving] = useState(false);
  return (
    <Dialog
      onOpenChange={(next: boolean) => {
        openTransfer(next);
      }}
      open={open}
    >
      <DialogBackdrop />
      <DialogContent>
        <div className="flex flex-col gap-6">
          <DialogTitle>{t("title")}</DialogTitle>
          <TransferSection
            description={t("backup.description")}
            title={t("backup.title")}
          >
            <FormatButton
              description={backupStatus}
              icon={PackageIcon}
              onSelect={runBackup}
              solid
              title={t("backup.action")}
            />
          </TransferSection>
          <TransferSection
            description={t("export.description")}
            title={t("export.title")}
          >
            <ul className="flex flex-col gap-2">
              {EXCHANGE_FORMATS.map((format) => (
                <li key={format.kind}>
                  <FormatButton
                    description={t(`export.${format.key}.description`)}
                    icon={format.icon}
                    onSelect={async () => {
                      const saved = await run(
                        async () =>
                          await exportProject(format.kind, { excludeLiving })
                      );
                      if (saved) {
                        openTransfer(false);
                      }
                    }}
                    title={t(`export.${format.key}.title`)}
                  />
                </li>
              ))}
            </ul>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={excludeLiving}
                onCheckedChange={(checked: boolean | "indeterminate") => {
                  setExcludeLiving(checked === true);
                }}
              >
                <CheckboxIndicator />
              </Checkbox>
              {t("export.excludeLiving")}
            </label>
          </TransferSection>
          <TransferSection
            description={t("import.description")}
            title={t("import.title")}
          >
            <div>
              <Button
                onClick={async () => {
                  const imported = await run(pickAndImport);
                  if (imported) {
                    openTransfer(false);
                  }
                }}
              >
                <FileUpIcon aria-hidden="true" />
                {t("import.action")}
              </Button>
            </div>
          </TransferSection>
          <div className="flex justify-end">
            <DialogClose>{t("common:actions.close")}</DialogClose>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
