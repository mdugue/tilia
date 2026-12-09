import { Button } from "@ui-sdk/react/button";
import { citationLinks, targetKey } from "@urahn/core";
import type { Citation, CitationLink, Source } from "@urahn/core";
import { PlusIcon, UnlinkIcon } from "lucide-react";
import { useMemo, useState } from "react";

import { useTranslation } from "../../i18n";
import { change } from "../../lib/run";
import { useSnapshot, useStoredSnapshot } from "../../state/app";
import { CitationDialog } from "../editors/citation-dialog";
import { MorphLink } from "../morph";
import { GoneRow, useGone } from "../record-field";
import { QualityBadge } from "./quality-badge";
import type { Target } from "./target-label";

interface Row {
  link: CitationLink;
  citation: Citation;
  source: Source | undefined;
}

const CitationFacts = ({ row }: { row: Row }) => {
  const { t } = useTranslation("persons");
  const { citation, source } = row;
  return (
    <>
      <span className="flex w-full items-center gap-2">
        <span className="min-w-0 flex-1 truncate font-medium">
          {source?.title ?? t("panels.citations.unknownSource")}
        </span>
        <QualityBadge quality={citation.quality} />
      </span>
      {citation.page ? (
        <span className="text-muted-foreground w-full truncate text-xs">
          {citation.page}
        </span>
      ) : null}
      {citation.transcription ? (
        <span className="text-muted-foreground line-clamp-2 w-full text-xs italic">
          „{citation.transcription}“
        </span>
      ) : null}
    </>
  );
};

/** A citation for reading: it leads to its source. */
const CitationLine = ({ row }: { row: Row }) => (
  <li>
    <MorphLink
      className="hover:bg-muted -mx-2 flex flex-col gap-0.5 rounded-lg px-2 py-1.5"
      id={row.citation.sourceId}
      section="sources"
      slot={`citation:${row.citation.id}`}
    >
      <CitationFacts row={row} />
    </MorphLink>
  </li>
);

interface CitationRowProps {
  row: Row;
  onOpen: (citationId: string) => void;
}

const CitationRow = ({ row, onOpen }: CitationRowProps) => {
  const { t } = useTranslation("persons");
  const { citation, source, link } = row;
  const title = source?.title ?? t("panels.citations.unknownSource");
  return (
    <li className="border-border bg-elevated flex items-start rounded-lg border">
      <button
        className="hover:bg-muted flex min-w-0 flex-1 flex-col gap-0.5 rounded-s-lg px-3 py-2 text-start"
        onClick={() => {
          onOpen(citation.id);
        }}
        type="button"
      >
        <CitationFacts row={row} />
      </button>
      <Button
        aria-label={t("panels.citations.unlink", { name: title })}
        className="m-1 shrink-0"
        data-variant="ghost"
        onClick={() => {
          void change((tx) => {
            tx.remove(citationLinks, link.id);
          });
        }}
      >
        <UnlinkIcon aria-hidden="true" />
      </Button>
    </li>
  );
};

interface CitationListProps {
  target: Target;
  /** Show the citations without any way to add, edit or unlink them. */
  readOnly?: boolean;
  /**
   * Only the citations there are, each to open or unlink: where a citation
   * is added from elsewhere (an event's menu), and nothing stands there
   * while there are none.
   */
  bare?: boolean;
}

/**
 * The citations that support one record: source, page, quality and an
 * excerpt of the transcription. Add, open and unlink in place.
 */
export const CitationList = ({
  target,
  readOnly = false,
  bare = false,
}: CitationListProps) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const [editor, setEditor] = useState<{ citationId?: string } | null>(null);
  const rows = useMemo(() => {
    const result: Row[] = [];
    for (const link of snapshot.citationLinksByTarget.get(
      targetKey(target.kind, target.id)
    ) ?? []) {
      const citation = snapshot.citations.get(link.citationId);
      if (citation) {
        result.push({
          citation,
          link,
          source: snapshot.sources.get(citation.sourceId),
        });
      }
    }
    return result;
  }, [snapshot, target.kind, target.id]);
  const stored = useStoredSnapshot();
  const gone = useGone(
    "citationLinks",
    (row) => row.targetKind === target.kind && row.targetId === target.id
  );
  const sourceTitle = (citationId: string): string => {
    const citation = stored.citations.get(citationId);
    const source = citation ? stored.sources.get(citation.sourceId) : undefined;
    return source?.title ?? t("panels.citations.unknownSource");
  };
  const defaults = useMemo(
    () => ({ targets: [{ id: target.id, kind: target.kind }] }),
    [target.kind, target.id]
  );

  if (readOnly) {
    return rows.length === 0 ? null : (
      <ul className="flex flex-col gap-1">
        {rows.map((row) => (
          <CitationLine key={row.link.id} row={row} />
        ))}
      </ul>
    );
  }
  if (bare && rows.length === 0 && gone.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-col gap-1.5">
      {rows.length === 0 && gone.length === 0 ? (
        <p className="text-muted-foreground text-xs">
          {t("panels.citations.empty")}
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {rows.map((row) => (
            <CitationRow
              key={row.link.id}
              onOpen={(citationId) => {
                setEditor({ citationId });
              }}
              row={row}
            />
          ))}
          {gone.map(({ row, restore }) => (
            <GoneRow key={row.id} restore={restore}>
              {sourceTitle(row.citationId)}
            </GoneRow>
          ))}
        </ul>
      )}
      {bare ? null : (
        <div>
          <Button
            data-variant="ghost"
            onClick={() => {
              setEditor({});
            }}
          >
            <PlusIcon aria-hidden="true" />
            {t("panels.citations.add")}
          </Button>
        </div>
      )}
      <CitationDialog
        citationId={editor?.citationId}
        defaults={defaults}
        onOpenChange={(open) => {
          if (!open) {
            setEditor(null);
          }
        }}
        open={editor !== null}
      />
    </div>
  );
};
