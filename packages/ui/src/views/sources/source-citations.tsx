import type { Citation, TranscriptionStatus } from "@tilia/core";
import { Button } from "@ui-sdk/react/button";
import { PlusIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { CitationDialog } from "../../components/editors/citation-dialog";
import { Section } from "../../components/page";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { citationsInPageOrder, excerpt } from "./grouping";
import { RecordLink } from "./record-link";

const EXCERPT_LENGTH = 220;

const BADGE =
  "inline-flex h-5 shrink-0 items-center rounded-full px-2 text-xs font-medium";

const QUALITY_CLASS: Record<string, string> = {
  "0": "bg-danger-soft text-destructive",
  "1": "bg-warning-soft text-warning",
  "2": "bg-info-soft text-info",
  "3": "bg-accent-soft text-primary",
};

const STATUS_CLASS: Record<TranscriptionStatus, string> = {
  ai_draft: "bg-warning-soft text-warning",
  manual: "bg-muted text-muted-foreground",
  verified: "bg-accent-soft text-primary",
};

export const QualityBadge = ({ quality }: { quality: number | null }) => {
  const { t } = useTranslation("sources");
  const key = quality === null ? "none" : String(quality);
  return (
    <span
      className={`${BADGE} tabular-nums ${QUALITY_CLASS[key] ?? "bg-muted text-muted-foreground"}`}
      title={t(`domain:quality.${key}`)}
    >
      <span className="sr-only">{t("citations.quality")}: </span>
      {quality ?? "–"}
    </span>
  );
};

export const TranscriptionBadge = ({
  status,
}: {
  status: TranscriptionStatus;
}) => {
  const { t } = useTranslation("sources");
  return (
    <span className={`${BADGE} ${STATUS_CLASS[status]}`}>
      {t(`domain:transcriptionStatus.${status}`)}
    </span>
  );
};

interface CitationRowProps {
  citation: Citation;
  onOpen: (citationId: string) => void;
}

const CitationRow = ({ citation, onOpen }: CitationRowProps) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const links = snapshot.citationLinksByCitation.get(citation.id) ?? [];
  const preview = excerpt(citation.transcription, EXCERPT_LENGTH);
  return (
    <li className="flex flex-col gap-1 p-1">
      <button
        className="hover:bg-muted flex flex-col gap-1 rounded-md px-2 py-1.5 text-start"
        onClick={() => {
          onOpen(citation.id);
        }}
        type="button"
      >
        <span className="flex w-full flex-wrap items-center gap-2">
          <span className="font-medium">
            {citation.page || t("citations.noPage")}
          </span>
          <span className="text-muted-foreground flex-1 text-xs tabular-nums">
            {labels.date(citation.dateValue, "short")}
          </span>
          {preview ? (
            <TranscriptionBadge status={citation.transcriptionStatus} />
          ) : null}
          <QualityBadge quality={citation.quality} />
        </span>
        {preview ? (
          <span className="text-muted-foreground line-clamp-2 text-sm italic">
            {preview}
          </span>
        ) : null}
      </button>
      {links.length > 0 ? (
        <span className="flex flex-wrap gap-x-4 gap-y-1 px-2 pb-1">
          {links.map((link) => (
            <RecordLink
              className="min-h-6"
              key={link.id}
              target={{ id: link.targetId, kind: link.targetKind }}
            />
          ))}
        </span>
      ) : (
        <span className="text-muted-foreground px-2 pb-1 text-xs">
          {t("citations.unlinked")}
        </span>
      )}
    </li>
  );
};

/** `{}` starts a new citation, an id edits one, `null` closes the dialog. */
type Editing = { citationId?: string } | null;

/** The findings recorded from one source, in page order. */
export const SourceCitations = ({ sourceId }: { sourceId: string }) => {
  const { t } = useTranslation("sources");
  const snapshot = useSnapshot();
  const locale = useLocale();
  const [editing, setEditing] = useState<Editing>(null);
  const citations = useMemo(
    () => citationsInPageOrder(snapshot, sourceId, locale),
    [snapshot, sourceId, locale]
  );

  return (
    <Section
      actions={
        <Button
          data-variant="ghost"
          onClick={() => {
            setEditing({});
          }}
        >
          <PlusIcon aria-hidden="true" />
          {t("citations.new")}
        </Button>
      }
      title={`${t("citations.title")} · ${citations.length}`}
    >
      {citations.length === 0 ? (
        <p className="text-muted-foreground text-sm">{t("citations.empty")}</p>
      ) : (
        <ul className="border-border bg-elevated divide-border m-0 flex list-none flex-col divide-y rounded-lg border p-0">
          {citations.map((citation) => (
            <CitationRow
              citation={citation}
              key={citation.id}
              onOpen={(citationId) => {
                setEditing({ citationId });
              }}
            />
          ))}
        </ul>
      )}
      <CitationDialog
        citationId={editing?.citationId}
        defaults={{ sourceId }}
        onOpenChange={(open: boolean) => {
          if (!open) {
            setEditing(null);
          }
        }}
        open={editing !== null}
      />
    </Section>
  );
};
