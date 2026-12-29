import { Toggle } from "@ui-sdk/react/toggle";
import { formatYear } from "@urahn/core";
import { CalendarRangeIcon, SearchIcon, XIcon } from "lucide-react";
import { useEffect } from "react";
import type { ReactNode } from "react";
import { flushSync } from "react-dom";
import { create } from "zustand";

import { SearchField } from "../../components/data-table/toolbar";
import { FilterBar } from "../../components/filters/filter-bar";
import { IconButton } from "../../components/icon-button";
import { useLocale, useTranslation } from "../../i18n";
import { focusSearch } from "../../keys/targets";
import { useIsMobile } from "../../lib/use-media-query";
import { isByFamilies, lensOf, useRoute } from "../../state/router";
import { useTreeEditing } from "../tree/root";
import { BarPlace } from "./bar-slot";
import { useFamilyClock } from "./clock";
import { setFamilyQuery, useFamilyFilter, useFamilyQuery } from "./filter";
import { FindSteps, useFindSteps } from "./find-steps";
import { LensSwitch } from "./lens-switch";
import { TreeReach } from "./tree-form";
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
  const locale = useLocale();
  const { year } = useFamilyFilter();
  if (year === null) {
    return null;
  }
  const label = t("years.livedIn", { year: formatYear(year, locale) });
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
  if (!span) {
    return null;
  }
  return (
    <Toggle
      // The map and the time have the years anyway; its place stays free, so
      // that nothing in the bar moves from one lens to the next.
      className={byYears ? "invisible max-md:hidden" : undefined}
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

/** On a phone: whether the search has its line under the lenses. */
const useSearchLine = create<{ open: boolean }>(() => ({ open: false }));

const SearchLineToggle = ({
  locked,
  open,
}: {
  /** Something is searched for: then the line cannot be put away. */
  locked: boolean;
  open: boolean;
}) => {
  const { t } = useTranslation("registers");
  return (
    <Toggle
      aria-label={t("persons.search")}
      className="w-10 shrink-0 px-0"
      disabled={locked}
      onPressedChange={(next: boolean) => {
        // Drawn at once: only a field focused within the tap gets the keyboard.
        flushSync(() => {
          useSearchLine.setState({ open: next });
        });
        if (next) {
          focusSearch();
        }
      }}
      pressed={open}
    >
      <SearchIcon aria-hidden="true" />
    </Toggle>
  );
};

/** Whether the list narrows its rows by filters of its own. */
const useRowsNarrowed = create<{ narrowed: boolean }>(() => ({
  narrowed: false,
}));

/** Keeps the filters in sight on a phone while they narrow the rows. */
export const useNarrowsRows = (narrowed: boolean): void => {
  useEffect(() => {
    useRowsNarrowed.setState({ narrowed });
    return () => {
      useRowsNarrowed.setState({ narrowed: false });
    };
  }, [narrowed]);
};

/**
 * The bar under the header, the same in every lens: which one it is, the
 * search and the filter, from the left in this order, so that nothing moves
 * when the lens changes or a filter is added. While the tree is edited there
 * is nothing to search it for, only the places to fill. Families as rows
 * bring their own filter.
 */
export const FamilyBar = () => {
  const { t } = useTranslation("registers");
  const editing = useTreeEditing();
  const mobile = useIsMobile();
  const route = useRoute();
  const lens = lensOf(route);
  const byFamilies = isByFamilies(route);
  const isFiltered = useRowsNarrowed((state) => state.narrowed);
  const { canReset, context, reset, year } = useFamilyFilter();
  const { query } = useFamilyQuery();
  const steps = useFindSteps();
  const wanted = useSearchLine((state) => state.open);
  if (editing) {
    return (
      <>
        <LensSwitch />
        <TreeReach />
      </>
    );
  }
  const narrowed = canReset || isFiltered || year !== null;
  const open = !mobile || wanted || narrowed;
  const inPicture = lens !== "list";
  return (
    <>
      <LensSwitch />
      {mobile ? <SearchLineToggle locked={narrowed} open={open} /> : null}
      {open ? (
        <>
          {/* One width for both, so that the steps push nothing aside. */}
          <div className="flex min-w-0 items-center max-[359px]:basis-full max-md:flex-1 max-md:basis-[55%] md:max-w-80 md:flex-1 md:basis-52">
            <SearchField
              className="min-w-0 flex-1"
              label={
                byFamilies ? t("families:register.search") : t("persons.search")
              }
              onChange={setFamilyQuery}
              onStep={inPicture && canReset ? steps.step : undefined}
              value={query}
            />
            {inPicture && steps.searching ? <FindSteps steps={steps} /> : null}
          </div>
          {byFamilies ? (
            <BarPlace slot="filter" />
          ) : (
            <FilterBar
              // The search field empties itself.
              canReset={context.filters.length > 0}
              context={context}
              onReset={reset}
            />
          )}
          <YearChip />
          <YearsToggle />
        </>
      ) : null}
      <TreeReach />
      <BarPlace slot="rows" />
    </>
  );
};
