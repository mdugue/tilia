import { birthOf, deathOf } from "@tilia/core";
import { useRef } from "react";

import { useListVirtualizer } from "../../components/data-table/use-list-virtualizer";
import { SexDot } from "../../components/person-chip";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { ancestorTerm } from "./model";
import type { AhnentafelRow } from "./model";

const ROW_HEIGHT = 44;
const OVERSCAN = 12;
const COLUMNS =
  "grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-x-3 px-4 md:grid-cols-[3.5rem_minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1.4fr)] md:px-6";

interface AhnentafelListProps {
  rows: AhnentafelRow[];
  selectedSosa: number | null;
  onSelect: (row: AhnentafelRow) => void;
}

interface ListRowProps {
  row: AhnentafelRow;
  selected: boolean;
  onSelect: (row: AhnentafelRow) => void;
}

const ListRow = ({ row, selected, onSelect }: ListRowProps) => {
  const snapshot = useSnapshot();
  const labels = useLabels();
  const locale = useLocale();
  const sex = snapshot.persons.get(row.personId)?.sex ?? "U";
  return (
    <button
      aria-pressed={selected}
      className={`${COLUMNS} hover:bg-muted aria-pressed:bg-accent-soft h-full w-full text-start`}
      onClick={() => {
        onSelect(row);
      }}
      type="button"
    >
      <span className="text-muted-foreground tabular-nums">{row.sosa}</span>
      <span className="flex min-w-0 items-center gap-2">
        <SexDot sex={sex} />
        <span className="truncate font-medium">
          {labels.person(row.personId)}
        </span>
      </span>
      <span className="text-muted-foreground hidden truncate text-xs md:block">
        {ancestorTerm(row.generation, sex, locale)}
      </span>
      <span className="hidden truncate text-xs tabular-nums md:block">
        {labels.date(birthOf(snapshot, row.personId)?.dateValue, "short")}
      </span>
      <span className="hidden truncate text-xs tabular-nums md:block">
        {labels.date(deathOf(snapshot, row.personId)?.dateValue, "short")}
      </span>
    </button>
  );
};

/** Classic numbered Ahnentafel: Kekulé number, name, birth and death. */
export const AhnentafelList = ({
  rows,
  selectedSosa,
  onSelect,
}: AhnentafelListProps) => {
  const { t } = useTranslation("fan");
  const scrollRef = useRef<HTMLDivElement>(null);
  const virtualizer = useListVirtualizer({
    count: rows.length,
    estimateSize: () => ROW_HEIGHT,
    overscan: OVERSCAN,
    scrollRef,
  });
  return (
    <div className="absolute inset-0 flex flex-col">
      <div
        aria-hidden="true"
        className={`${COLUMNS} border-border text-muted-foreground shrink-0 border-b py-2 text-xs font-semibold tracking-wide uppercase`}
      >
        <span>{t("list.number")}</span>
        <span>{t("list.name")}</span>
        <span className="hidden md:block">{t("list.relation")}</span>
        <span className="hidden md:block">{t("list.birth")}</span>
        <span className="hidden md:block">{t("list.death")}</span>
      </div>
      <div className="tilia-scroll min-h-0 flex-1" ref={scrollRef}>
        <ul
          aria-label={t("mode.list")}
          className="relative"
          style={{ height: virtualizer.getTotalSize() }}
        >
          {virtualizer.getVirtualItems().map((item) => {
            const row = rows[item.index];
            return row ? (
              <li
                className="border-border absolute inset-x-0 top-0 border-b"
                key={row.sosa}
                style={{
                  height: item.size,
                  transform: `translateY(${item.start}px)`,
                }}
              >
                <ListRow
                  onSelect={onSelect}
                  row={row}
                  selected={row.sosa === selectedSosa}
                />
              </li>
            ) : null;
          })}
        </ul>
      </div>
    </div>
  );
};
