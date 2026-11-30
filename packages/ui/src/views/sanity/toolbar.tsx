import { sanityCodeLabel } from "@tilia/core";
import type { SanityCode, SanitySeverity } from "@tilia/core";
import { Input } from "@ui-sdk/react/input";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectTrigger,
} from "@ui-sdk/react/select";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";

import { useLocale, useTranslation } from "../../i18n";
import { GROUP_MODES, SEVERITIES } from "./logic";
import type { GroupMode, IssueFilter } from "./logic";
import { OptionsPopover } from "./options-popover";
import { SeverityIcon } from "./severity";
import { useSanityStore } from "./store";

const isGroupMode = (value: unknown): value is GroupMode =>
  GROUP_MODES.some((mode) => mode === value);

const isSeverity = (value: string): value is SanitySeverity =>
  SEVERITIES.some((severity) => severity === value);

interface SeverityChipsProps {
  counts: Record<SanitySeverity, number>;
  value: readonly SanitySeverity[];
  onChange: (value: SanitySeverity[]) => void;
}

/** Counts per severity; pressing one or more narrows the list. */
const SeverityChips = ({ counts, value, onChange }: SeverityChipsProps) => {
  const { t } = useTranslation("sanity");
  return (
    <ToggleGroup
      aria-label={t("filter.severity")}
      multiple
      onValueChange={(next: string[]) => {
        onChange(next.filter(isSeverity));
      }}
      value={[...value]}
    >
      {SEVERITIES.map((severity) => (
        <Toggle key={severity} value={severity}>
          <SeverityIcon severity={severity} />
          {t(`severity.${severity}`, { count: counts[severity] })}
        </Toggle>
      ))}
    </ToggleGroup>
  );
};

interface CodeSelectProps {
  codes: { code: SanityCode; count: number }[];
  value: readonly SanityCode[];
  onChange: (value: SanityCode[]) => void;
}

const CodeSelect = ({ codes, value, onChange }: CodeSelectProps) => {
  const { t } = useTranslation("sanity");
  const locale = useLocale();
  const items = codes.map(({ code, count }) => ({
    label: `${sanityCodeLabel(code, locale)} (${count})`,
    value: code,
  }));
  const offered = new Set<string>(codes.map(({ code }) => code));
  return (
    <Select
      items={items}
      multiple
      onValueChange={(next: string | string[] | null) => {
        const picked = Array.isArray(next) ? next : [];
        onChange(
          codes.map(({ code }) => code).filter((code) => picked.includes(code))
        );
      }}
      value={value.filter((code) => offered.has(code))}
    >
      <SelectLabel className="sr-only">{t("filter.checks")}</SelectLabel>
      <SelectTrigger>
        {value.length === 0
          ? t("filter.allChecks")
          : t("filter.someChecks", { count: value.length })}
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
            <SelectItemIndicator />
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

/** "Missing sources" and "possible duplicates" can dwarf everything else. */
const NoisyChecks = () => {
  const { t } = useTranslation("sanity");
  const sources = useSanityStore((state) => state.includeMissingSources);
  const duplicates = useSanityStore((state) => state.includeDuplicates);
  return (
    <>
      <Toggle
        onPressedChange={(pressed: boolean) => {
          useSanityStore.setState({ includeMissingSources: pressed });
        }}
        pressed={sources}
      >
        {t("filter.missingSources")}
      </Toggle>
      <Toggle
        onPressedChange={(pressed: boolean) => {
          useSanityStore.setState({ includeDuplicates: pressed });
        }}
        pressed={duplicates}
      >
        {t("filter.duplicates")}
      </Toggle>
    </>
  );
};

interface SanityToolbarProps {
  counts: Record<SanitySeverity, number>;
  codes: { code: SanityCode; count: number }[];
  filter: IssueFilter;
  onFilterChange: (filter: IssueFilter) => void;
  showIgnored: boolean;
  onShowIgnoredChange: (show: boolean) => void;
  ignoredCount: number;
}

export const SanityToolbar = ({
  counts,
  codes,
  filter,
  onFilterChange,
  showIgnored,
  onShowIgnoredChange,
  ignoredCount,
}: SanityToolbarProps) => {
  const { t } = useTranslation("sanity");
  const groupMode = useSanityStore((state) => state.groupMode);
  return (
    <>
      <SeverityChips
        counts={counts}
        onChange={(severities) => {
          onFilterChange({ ...filter, severities });
        }}
        value={filter.severities}
      />
      <CodeSelect
        codes={codes}
        onChange={(next) => {
          onFilterChange({ ...filter, codes: next });
        }}
        value={filter.codes}
      />
      <Input
        aria-label={t("filter.person")}
        className="w-44"
        onValueChange={(text: string) => {
          onFilterChange({ ...filter, text });
        }}
        placeholder={t("filter.person")}
        type="search"
        value={filter.text}
      />
      <NoisyChecks />
      <div className="ms-auto flex flex-wrap items-center gap-2">
        <SegmentedControl
          aria-label={t("group.label")}
          onValueChange={(next: string | null) => {
            if (isGroupMode(next)) {
              useSanityStore.setState({ groupMode: next });
            }
          }}
          value={groupMode}
        >
          <SegmentedControlIndicator />
          {GROUP_MODES.map((mode) => (
            <SegmentedControlItem key={mode} value={mode}>
              {t(`group.${mode}`)}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <label className="flex items-center gap-2 text-sm">
          {t("filter.showIgnored", { count: ignoredCount })}
          <Switch
            checked={showIgnored}
            onCheckedChange={(checked: boolean) => {
              onShowIgnoredChange(checked);
            }}
          >
            <SwitchThumb />
          </Switch>
        </label>
        <OptionsPopover />
      </div>
    </>
  );
};
