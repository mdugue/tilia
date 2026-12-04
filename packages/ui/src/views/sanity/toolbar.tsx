import type { SanityIssue } from "@urahn/core";

import { SearchField } from "../../components/data-table/toolbar";
import { FilterBar, PresetBar } from "../../components/filters/filter-bar";
import type {
  FilterContext,
  FilterPreset,
} from "../../components/filters/model";
import { useTranslation } from "../../i18n";
import { OptionsPopover } from "./options-popover";

interface SanityToolbarProps {
  context: FilterContext<SanityIssue>;
  presets: readonly FilterPreset[];
  query: string;
  onQueryChange: (query: string) => void;
  canReset: boolean;
  onReset: () => void;
  showIgnored: boolean;
  onShowIgnoredChange: (show: boolean) => void;
  ignoredCount: number;
}

/**
 * The same controls as every register: views, the search (by person),
 * "Filter"; then the options of the check itself, grouping included.
 */
export const SanityToolbar = ({
  context,
  presets,
  query,
  onQueryChange,
  canReset,
  onReset,
  showIgnored,
  onShowIgnoredChange,
  ignoredCount,
}: SanityToolbarProps) => {
  const { t } = useTranslation("sanity");
  return (
    <>
      <PresetBar context={context} presets={presets} />
      <SearchField
        label={t("filter.person")}
        onChange={onQueryChange}
        value={query}
      />
      <FilterBar canReset={canReset} context={context} onReset={onReset} />
      <OptionsPopover
        ignoredCount={ignoredCount}
        onShowIgnoredChange={onShowIgnoredChange}
        showIgnored={showIgnored}
      />
    </>
  );
};
