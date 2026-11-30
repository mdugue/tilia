import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";
import { DownloadIcon } from "lucide-react";
import type { ReactNode } from "react";

import { useTranslation } from "../../i18n";
import {
  CHART_MODES,
  generationRange,
  isChartMode,
  OPENING_ANGLES,
  toOpeningAngle,
  useFanSettings,
} from "./settings";

interface Option {
  value: string;
  label: string;
}

interface OptionSelectProps {
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
}

const OptionSelect = ({
  label,
  value,
  options,
  onChange,
}: OptionSelectProps) => (
  <Select
    items={options}
    onValueChange={(next: string | string[] | null) => {
      if (typeof next === "string") {
        onChange(next);
      }
    }}
    value={value}
  >
    <SelectLabel className="sr-only">{label}</SelectLabel>
    <SelectTrigger>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {options.map((option) => (
        <SelectItem key={option.value} value={option.value}>
          {option.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

const ExportPopover = ({ onExport }: { onExport: () => void }) => {
  const { t } = useTranslation("fan");
  const printLight = useFanSettings((state) => state.printLight);
  return (
    <Popover>
      <PopoverTrigger>
        <DownloadIcon aria-hidden="true" />
        {t("export.button")}
      </PopoverTrigger>
      <PopoverContent>
        <PopoverTitle>{t("export.title")}</PopoverTitle>
        <PopoverDescription>{t("export.hint")}</PopoverDescription>
        <label className="flex items-center justify-between gap-3 text-sm">
          {t("export.printLight")}
          <Switch
            checked={printLight}
            onCheckedChange={(checked: boolean) => {
              useFanSettings.setState({ printLight: checked });
            }}
          >
            <SwitchThumb />
          </Switch>
        </label>
        <PopoverClose data-variant="solid" onClick={onExport}>
          {t("export.download")}
        </PopoverClose>
      </PopoverContent>
    </Popover>
  );
};

interface FanToolbarProps {
  /** Generations in effect (stored value or device default, clamped). */
  generations: number;
  onExport: () => void;
  /** Extra controls at the end of the bar. */
  children?: ReactNode;
}

/** Mode, depth, opening angle and export; wraps into a compact bar. */
export const FanToolbar = ({
  generations,
  onExport,
  children,
}: FanToolbarProps) => {
  const { t } = useTranslation("fan");
  const mode = useFanSettings((state) => state.mode);
  const openingAngle = useFanSettings((state) => state.openingAngle);
  const { min, max } = generationRange(mode);
  const generationOptions = Array.from(
    { length: max - min + 1 },
    (_unused, index) => ({
      label: t("generations.option", { count: min + index }),
      value: String(min + index),
    })
  );
  const angleOptions = OPENING_ANGLES.map((angle) => ({
    label: t("opening.option", { angle }),
    value: String(angle),
  }));
  return (
    <>
      <SegmentedControl
        aria-label={t("mode.label")}
        onValueChange={(next: string | null) => {
          if (isChartMode(next)) {
            useFanSettings.setState({ mode: next });
          }
        }}
        value={mode}
      >
        <SegmentedControlIndicator />
        {CHART_MODES.map((option) => (
          <SegmentedControlItem key={option} value={option}>
            {t(`mode.${option}`)}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <OptionSelect
        label={t("generations.label")}
        onChange={(value) => {
          useFanSettings.setState({ generations: Number(value) });
        }}
        options={generationOptions}
        value={String(generations)}
      />
      {mode === "fan" ? (
        <OptionSelect
          label={t("opening.label")}
          onChange={(value) => {
            const angle = toOpeningAngle(value);
            if (angle !== null) {
              useFanSettings.setState({ openingAngle: angle });
            }
          }}
          options={angleOptions}
          value={String(openingAngle)}
        />
      ) : null}
      <div className="ms-auto flex items-center gap-2">
        {children}
        {mode === "list" ? null : <ExportPopover onExport={onExport} />}
      </div>
    </>
  );
};
