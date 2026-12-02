import type { ReactNode } from "react";

import { FilterSelect } from "../../components/data-table/toolbar";
import { useTranslation } from "../../i18n";
import { generationRange, useFanSettings } from "./settings";
import type { ChartMode } from "./settings";

interface FanToolbarProps {
  mode: ChartMode;
  /** Generations in effect (stored value or device default, clamped). */
  generations: number;
  /** Extra controls at the end of the bar. */
  children?: ReactNode;
}

/** How many generations the chart shows. */
export const FanToolbar = ({
  mode,
  generations,
  children,
}: FanToolbarProps) => {
  const { t } = useTranslation("fan");
  const { min, max } = generationRange(mode);
  const options = Array.from({ length: max - min + 1 }, (_unused, index) => ({
    label: t("generations.option", { count: min + index }),
    value: String(min + index),
  }));
  return (
    <>
      <FilterSelect
        label={t("generations.label")}
        onChange={(value) => {
          useFanSettings.setState({ generations: Number(value) });
        }}
        options={options}
        value={String(generations)}
      />
      <div className="ms-auto flex items-center gap-2">{children}</div>
    </>
  );
};
