import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";

import { useTranslation } from "../i18n";
import { useApp } from "../state/app";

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
                <ul className="urahn-scroll text-muted-foreground mt-2 flex max-h-40 list-disc flex-col gap-1 ps-5">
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
