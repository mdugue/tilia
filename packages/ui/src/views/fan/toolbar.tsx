import { FilterSelect } from "../../components/data-table/toolbar";
import { TermHint } from "../../components/term-hint";
import { useTranslation } from "../../i18n";
import { ImplexLegend } from "./implex-legend";
import { generationRange, useFanSettings } from "./settings";
import type { ChartMode } from "./settings";
import type { useChart } from "./use-chart";

interface ChartOptionsProps {
  mode: ChartMode;
  /** Generations in effect (stored value or device default, clamped). */
  generations: number;
  /** Pedigree collapse, where it occurs in the chart. */
  implex: ReturnType<typeof useChart>["implex"] | null;
}

/** The view menu of the ancestor charts: how many generations, and the implex where there is one. */
export const ChartOptions = ({
  mode,
  generations,
  implex,
}: ChartOptionsProps) => {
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
      {implex ? (
        <div className="border-border mt-1 flex flex-col gap-1 border-t pt-3">
          <div className="flex items-center text-sm font-medium">
            {t("implex.title")}
            <TermHint term="ahnenschwund" />
          </div>
          <ImplexLegend stats={implex.stats} summary={implex.summary} />
        </div>
      ) : null}
    </>
  );
};
