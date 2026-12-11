import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { useId, useState } from "react";

import { useTranslation } from "../i18n";
import { summarizeKept } from "../lib/kept-structures";
import type { KeptSummary } from "../lib/kept-structures";
import { run } from "../lib/run";
import { splitImportedSurnames, useApp } from "../state/app";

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

/**
 * "von Siemens" was read as particle and name. Ticked from the start; taking
 * the tick away puts the particles back into the surnames.
 */
const SurnamePrefixes = ({ nameIds }: { nameIds: readonly string[] }) => {
  const { t } = useTranslation("transfer");
  const id = useId();
  const [split, setSplit] = useState(true);
  const [busy, setBusy] = useState(false);
  const turn = async (wanted: boolean) => {
    setSplit(wanted);
    setBusy(true);
    const done = await run(async () => {
      await splitImportedSurnames(nameIds, wanted);
      return true;
    });
    // The box says what is stored: it goes back when that failed.
    if (!done) {
      setSplit(!wanted);
    }
    setBusy(false);
  };
  return (
    <label className="flex items-start gap-2 text-sm">
      <Checkbox
        aria-describedby={`${id}-hint`}
        aria-labelledby={`${id}-label`}
        checked={split}
        className="mt-0.5"
        disabled={busy}
        onCheckedChange={(next: boolean | "indeterminate") => {
          void turn(next === true);
        }}
      >
        <CheckboxIndicator />
      </Checkbox>
      <span className="flex min-w-0 flex-col">
        <span id={`${id}-label`}>{t("report.surnamePrefixes.label")}</span>
        <span
          className="text-muted-foreground text-xs text-pretty"
          id={`${id}-hint`}
        >
          {t("report.surnamePrefixes.hint", { count: nameIds.length })}
        </span>
      </span>
    </label>
  );
};

/** What the file holds that Urahn keeps for the export but does not show. */
const KeptStructures = ({ groups }: { groups: readonly KeptSummary[] }) => {
  const { t } = useTranslation("transfer");
  const total = groups.reduce((sum, group) => sum + group.count, 0);
  return (
    <details className="text-sm">
      <summary className="cursor-default font-medium">
        {t("report.kept.summary", { count: total })}
      </summary>
      <div className="text-muted-foreground mt-2 flex flex-col gap-2">
        <p className="text-pretty">{t("report.kept.hint")}</p>
        <ul className="flex list-disc flex-col gap-1 ps-5">
          {groups.map((group) => (
            <li key={group.group}>
              {t(`report.kept.groups.${group.group}`, { count: group.count })}
              {group.tags.length > 0 ? (
                <span className="font-mono text-xs">
                  {" "}
                  ({group.tags.join(", ")})
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
};

/** Summary shown once after a GEDCOM / GEDZIP import. */
export const ImportReportDialog = () => {
  const { t } = useTranslation("transfer");
  const report = useApp((state) => state.lastImport);
  const kept = summarizeKept(report?.preservedTags ?? {});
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
            {report.missingMediaFiles > 0 ? (
              <p className="text-sm text-pretty">
                {t("report.missingMedia", { count: report.missingMediaFiles })}
              </p>
            ) : null}
            {report.splitSurnameIds.length > 0 ? (
              <SurnamePrefixes nameIds={report.splitSurnameIds} />
            ) : null}
            {kept.length > 0 ? <KeptStructures groups={kept} /> : null}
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
