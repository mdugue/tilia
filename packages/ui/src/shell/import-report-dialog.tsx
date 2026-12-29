import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { ChevronRightIcon } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import { KeepReadIn } from "../components/backup-card";
import { KeptList } from "../components/kept-list";
import { Option } from "../components/option";
import { useTranslation } from "../i18n";
import { summarizeKept } from "../lib/kept-structures";
import type { KeptOverview } from "../lib/kept-structures";
import { run } from "../lib/run";
import { splitImportedSurnames, useApp, useSnapshot } from "../state/app";
import { formatRoute } from "../state/router";
import { useCompletions } from "../views/places/gazetteer/use-completions";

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
    <div className="text-sm">
      <Option
        checked={split}
        disabled={busy}
        hint={t("report.surnamePrefixes.hint", { count: nameIds.length })}
        onChange={(next) => {
          void turn(next);
        }}
      >
        {t("report.surnamePrefixes.label")}
      </Option>
    </div>
  );
};

/** A part of the report that stands folded under what it is about. */
const Folded = ({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) => (
  <Collapsible className="text-sm">
    <CollapsibleTrigger className="gap-1.5 text-start font-medium">
      <ChevronRightIcon
        aria-hidden="true"
        className="urahn-disclosure text-muted-foreground size-4 shrink-0"
      />
      {title}
    </CollapsibleTrigger>
    <CollapsiblePanel hiddenUntilFound>{children}</CollapsiblePanel>
  </Collapsible>
);

/** What the file holds that Urahn keeps for the export but does not show. */
const KeptStructures = ({ groups, total }: KeptOverview) => {
  const { t } = useTranslation("transfer");
  return (
    <Folded title={t("report.kept.summary", { count: total })}>
      <div className="text-muted-foreground flex flex-col gap-2 pt-2">
        <p className="text-pretty">{t("report.kept.hint")}</p>
        <KeptList groups={groups} />
      </div>
    </Folded>
  );
};

const close = (): void => {
  useApp.setState({ lastImport: null });
};

/** Offers what the place directory knows; quiet until that is found. */
const PlacesOffer = () => {
  const { t } = useTranslation("transfer");
  const { completions } = useCompletions(useSnapshot());
  const count =
    completions?.filter(({ group }) => group === "certain").length ?? 0;
  return (
    <Collapsible className="text-sm" open={count > 0}>
      <CollapsiblePanel>
        <p className="m-0 text-pretty">
          {t("report.places", { count })}{" "}
          <a
            className="font-medium"
            href={formatRoute({ part: "complete", view: "places" })}
            onClick={close}
          >
            {t("report.placesLink")}
          </a>
        </p>
      </CollapsiblePanel>
    </Collapsible>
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
          close();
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
            {report.counts.places > 0 ? <PlacesOffer /> : null}
            {report.splitSurnameIds.length > 0 ? (
              <SurnamePrefixes nameIds={report.splitSurnameIds} />
            ) : null}
            {kept.total > 0 ? <KeptStructures {...kept} /> : null}
            {report.warnings.length > 0 ? (
              <Folded
                title={t("report.warnings", { count: report.warnings.length })}
              >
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
              </Folded>
            ) : null}
            <KeepReadIn />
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
