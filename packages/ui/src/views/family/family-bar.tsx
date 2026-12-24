import { Toggle } from "@ui-sdk/react/toggle";
import { CalendarRangeIcon, XIcon } from "lucide-react";
import type { ReactNode } from "react";

import { SearchField } from "../../components/data-table/toolbar";
import { FilterBar } from "../../components/filters/filter-bar";
import { IconButton } from "../../components/icon-button";
import { useTranslation } from "../../i18n";
import { useTreeEditing } from "../tree/root";
import { useFamilyClock } from "./clock";
import { setFamilyQuery, useFamilyFilter } from "./filter";
import { LensSwitch } from "./lens-switch";
import { setFamilyYear } from "./year";
import { useLivesByYears, useYearsOpen } from "./year-bar";

/** Something the lenses are narrowed by that is no filter of its own. */
export const NarrowChip = ({
  children,
  label,
  onRemove,
}: {
  children: ReactNode;
  /** What the cross does. */
  label: string;
  onRemove: () => void;
}) => (
  <span className="border-border bg-background inline-flex h-8 shrink-0 items-stretch overflow-hidden rounded-lg border text-sm">
    <span className="flex items-center ps-2.5 pe-1 whitespace-nowrap tabular-nums">
      {children}
    </span>
    <IconButton
      className="text-muted-foreground h-full rounded-none border-0 px-1.5"
      label={label}
      onClick={onRemove}
    >
      <XIcon aria-hidden="true" />
    </IconButton>
  </span>
);

/** The year that is looked at, beside the filters it narrows with. */
const YearChip = () => {
  const { t } = useTranslation("graph");
  const { year } = useFamilyFilter();
  if (year === null) {
    return null;
  }
  const label = t("years.livedIn", { year: String(year) });
  return (
    <NarrowChip
      label={t("registers:filters.remove", { label })}
      onRemove={() => {
        setFamilyYear(null);
      }}
    >
      {label}
    </NarrowChip>
  );
};

/** Opens the years under a lens that does not live by them, and puts them away. */
const YearsToggle = () => {
  const { t } = useTranslation("graph");
  const byYears = useLivesByYears();
  const open = useYearsOpen((state) => state.open);
  const { allTimes, span, timed } = useFamilyClock();
  if (byYears || !span) {
    return null;
  }
  return (
    <Toggle
      onPressedChange={(pressed) => {
        useYearsOpen.setState({ open: pressed });
        if (!pressed) {
          allTimes();
        }
      }}
      pressed={open || timed}
    >
      <CalendarRangeIcon aria-hidden="true" />
      <span className="max-md:sr-only">{t("years.show")}</span>
    </Toggle>
  );
};

/**
 * The bar under the header, the same in every lens: which one it is, the
 * search and the filter. While the tree is edited there is nothing to
 * search it for, only the places to fill. `filter` and `searchLabel` take
 * the place of the persons' where the rows are families.
 */
export const FamilyBar = ({
  filter,
  searchLabel,
}: {
  filter?: ReactNode;
  searchLabel?: string;
}) => {
  const { t } = useTranslation("registers");
  const editing = useTreeEditing();
  const { canReset, context, query, reset } = useFamilyFilter();
  return (
    <>
      <LensSwitch />
      {editing ? null : (
        <>
          <SearchField
            className="min-w-24 flex-1 md:ms-auto md:max-w-xs"
            label={searchLabel ?? t("persons.search")}
            onChange={setFamilyQuery}
            value={query}
          />
          {filter ?? (
            <FilterBar canReset={canReset} context={context} onReset={reset} />
          )}
          <YearChip />
          <YearsToggle />
        </>
      )}
    </>
  );
};
