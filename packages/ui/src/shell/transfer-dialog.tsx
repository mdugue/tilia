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

import { useTranslation } from "../i18n";
import { run } from "../lib/run";
import { exportProject, pickAndImport, useApp } from "../state/app";
import type { ExportKind } from "../state/app";
import { openTransfer, useUi } from "../state/ui";

const FORMATS: {
  kind: ExportKind;
  key: "tilia" | "gedzip" | "gedcom7" | "gedcom551";
  icon: LucideIcon;
}[] = [
  { icon: PackageIcon, key: "tilia", kind: "tilia" },
  { icon: FileArchiveIcon, key: "gedzip", kind: "gedzip" },
  { icon: FileTextIcon, key: "gedcom7", kind: "gedcom-7.0" },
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

/** Export the open project or import a file as a new project. */
export const TransferDialog = () => {
  const { t } = useTranslation("transfer");
  const open = useUi((state) => state.transferOpen);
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
        <div className="flex flex-col gap-5">
          <DialogTitle>{t("title")}</DialogTitle>
          <section className="flex flex-col gap-2">
            <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
              {t("export.title")}
            </h3>
            <ul className="flex flex-col gap-2">
              {FORMATS.map((format) => (
                <li
                  className="border-border flex items-center gap-3 rounded-lg border px-3 py-2"
                  key={format.kind}
                >
                  <format.icon
                    aria-hidden="true"
                    className="text-muted-foreground size-5 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {t(`export.${format.key}.title`)}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {t(`export.${format.key}.description`)}
                    </p>
                  </div>
                  <Button
                    aria-label={`${t("export.title")}: ${t(`export.${format.key}.title`)}`}
                    onClick={async () => {
                      const saved = await run(
                        async () =>
                          await exportProject(format.kind, {
                            excludeLiving:
                              format.kind !== "tilia" && excludeLiving,
                          })
                      );
                      if (saved) {
                        openTransfer(false);
                      }
                    }}
                  >
                    <DownloadIcon aria-hidden="true" />
                  </Button>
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
          </section>
          <section className="flex flex-col gap-2">
            <h3 className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
              {t("import.title")}
            </h3>
            <DialogDescription>{t("import.description")}</DialogDescription>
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
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
};
