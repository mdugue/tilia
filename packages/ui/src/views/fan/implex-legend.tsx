import type { ImplexGeneration } from "@tilia/core";

import { useLocale, useTranslation } from "../../i18n";
import type { ImplexSummary } from "./layout";

interface ImplexLegendProps {
  stats: ImplexGeneration[];
  summary: ImplexSummary;
}

/** Pedigree collapse per generation: possible, known and distinct slots. */
export const ImplexLegend = ({ stats, summary }: ImplexLegendProps) => {
  const { t } = useTranslation("fan");
  const locale = useLocale();
  const percent = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 1,
  }).format(summary.percent);
  const collapsed = summary.known > summary.distinct;
  return (
    <div className="flex flex-col gap-2 text-xs">
      <table className="w-full tabular-nums">
        <caption className="sr-only">{t("implex.title")}</caption>
        <thead className="text-muted-foreground">
          <tr>
            <th className="py-0.5 text-start font-medium" scope="col">
              {t("implex.generation")}
            </th>
            <th className="py-0.5 text-end font-medium" scope="col">
              {t("implex.possible")}
            </th>
            <th className="py-0.5 text-end font-medium" scope="col">
              {t("implex.known")}
            </th>
            <th className="py-0.5 text-end font-medium" scope="col">
              {t("implex.distinct")}
            </th>
          </tr>
        </thead>
        <tbody>
          {stats.map((row) => (
            <tr
              className={row.distinct < row.known ? "text-warning" : ""}
              key={row.generation}
            >
              <th className="py-0.5 text-start font-normal" scope="row">
                {row.generation}
              </th>
              <td className="py-0.5 text-end">{row.possible}</td>
              <td className="py-0.5 text-end">{row.known}</td>
              <td className="py-0.5 text-end">{row.distinct}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={collapsed ? "text-warning font-medium" : ""}>
        {collapsed ? t("implex.total", { percent }) : t("implex.none")}
      </p>
      {collapsed ? (
        <p className="text-muted-foreground">{t("implex.legend")}</p>
      ) : null}
    </div>
  );
};
