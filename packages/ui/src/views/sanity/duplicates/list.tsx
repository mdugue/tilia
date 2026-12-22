import { Button } from "@ui-sdk/react/button";
import type { DuplicateFind } from "@urahn/core";
import { MergeIcon } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { useRowGlide } from "../../../components/data-table/row-glide";
import { useListVirtualizer } from "../../../components/data-table/use-list-virtualizer";
import { SearchHighlight } from "../../../components/highlight";
import { useLocale, useTranslation } from "../../../i18n";
import { useSnapshot } from "../../../state/app";
import { IssueCard } from "../issue-list";
import { callDifferent, storeMerges } from "./actions";
import { ApartCard, FindCard, InsideCard } from "./find-card";
import { certainFinds, duplicateRows, mergesOf } from "./logic";
import type { DuplicateEntry, DuplicateRow } from "./logic";
import { useRecordWords } from "./words";

const HEADER_HEIGHT = 44;
const ENTRY_HEIGHT = 100;
const LEAD_HEIGHT = 130;
const OVERSCAN = 8;

/** Merges at once what leaves nothing to decide; the user starts it. */
const CertainCard = ({ finds }: { finds: readonly DuplicateFind[] }) => {
  const { t } = useTranslation("duplicates");
  const snapshot = useSnapshot();
  const words = useRecordWords();
  const count = finds.length;
  return (
    <section className="bg-accent-soft flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg p-3">
      <div className="min-w-0 flex-1 basis-72">
        <h2 className="text-sm font-semibold">
          {t("certain.title", { count })}
        </h2>
        <p className="m-0 text-sm text-pretty">
          {t("certain.text", { count })}
        </p>
      </div>
      <Button
        data-variant="solid"
        onClick={() => {
          void storeMerges(
            snapshot,
            mergesOf(snapshot, finds),
            words.notes(snapshot),
            t("certain.done", { count })
          );
        }}
      >
        <MergeIcon aria-hidden="true" />
        {t("certain.action", { count })}
      </Button>
    </section>
  );
};

type ListRow = DuplicateRow | { type: "lead"; key: string };

const LEAD_ROW: ListRow = { key: "lead", type: "lead" };

const HEIGHTS: Record<ListRow["type"], number> = {
  entry: ENTRY_HEIGHT,
  header: HEADER_HEIGHT,
  lead: LEAD_HEIGHT,
};

interface DuplicateListProps {
  entries: readonly DuplicateEntry[];
  glideKey: unknown;
  query: string;
  /** Hidden checks of persons and families, by issue id. */
  ignored: ReadonlySet<string>;
  onToggleIgnored: (issueId: string) => void;
}

/** What is there twice, by kind; only the rows in view are mounted. */
export const DuplicateList = ({
  entries,
  glideKey,
  query,
  ignored,
  onToggleIgnored,
}: DuplicateListProps) => {
  const { t } = useTranslation("duplicates");
  const locale = useLocale();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  useRowGlide(scrollRef, glideKey);
  const certain = useMemo(() => certainFinds(entries), [entries]);
  const rows = useMemo<ListRow[]>(
    () => [
      ...(certain.length > 0 ? [LEAD_ROW] : []),
      ...duplicateRows(entries),
    ],
    [certain, entries]
  );
  const virtualizer = useListVirtualizer({
    estimateSize: (index) => HEIGHTS[rows[index]?.type ?? "entry"],
    items: rows,
    overscan: OVERSCAN,
    restoreKey: "duplicates",
    rowKey: (index) => rows[index]?.key ?? String(index),
    scrollRef,
  });
  const cardOf = (entry: DuplicateEntry): ReactNode => {
    switch (entry.type) {
      case "find": {
        return (
          <FindCard
            find={entry.find}
            onOpenChange={(open) => {
              setOpened((before) => {
                const next = new Set(before);
                if (open) {
                  next.add(entry.key);
                } else {
                  next.delete(entry.key);
                }
                return next;
              });
            }}
            open={opened.has(entry.key)}
          />
        );
      }
      case "inside": {
        return <InsideCard inside={entry.inside} />;
      }
      case "issue": {
        const { issue } = entry;
        const isIgnored = ignored.has(issue.id);
        return (
          <IssueCard
            ignored={isIgnored}
            issue={issue}
            onToggleIgnored={(issueId) => {
              if (entry.kind === "person" && !isIgnored) {
                void callDifferent(issue.personIds);
              } else {
                onToggleIgnored(issueId);
              }
            }}
          />
        );
      }
      case "apart": {
        return <ApartCard entry={entry} />;
      }
      default: {
        return null;
      }
    }
  };
  const contentOf = (row: ListRow): ReactNode => {
    if (row.type === "lead") {
      return <CertainCard finds={certain} />;
    }
    return row.type === "header" ? (
      <h2 className="flex items-center gap-2 pt-3 pb-1 text-sm font-semibold">
        {t(`kinds.${row.kind}`)}
        <span className="text-muted-foreground text-xs font-normal tabular-nums">
          {row.count.toLocaleString(locale)}
        </span>
      </h2>
    ) : (
      cardOf(row.entry)
    );
  };
  return (
    <SearchHighlight query={query}>
      <div className="urahn-scroll absolute inset-0" ref={scrollRef}>
        <ul
          aria-label={t("tabs.duplicates")}
          className="relative mx-auto max-w-3xl"
          style={{ height: virtualizer.size }}
        >
          {virtualizer.items.map((item) => {
            const row = rows[item.index];
            return row ? (
              <li
                className={`absolute inset-x-0 top-0 px-4 pb-2 md:px-6 ${row.type === "lead" ? "pt-3" : ""}`}
                data-glide={row.key}
                key={row.key}
                ref={(element) => virtualizer.measure(item.index, element)}
                style={{ transform: `translateY(${item.start}px)` }}
              >
                {contentOf(row)}
              </li>
            ) : null;
          })}
        </ul>
      </div>
    </SearchHighlight>
  );
};
