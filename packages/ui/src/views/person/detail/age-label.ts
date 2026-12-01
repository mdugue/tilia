import { useTranslation } from "../../../i18n";
import { ageStyleOf } from "../timeline";
import type { TimelineAge } from "../timeline";

const AGE_KEY = {
  approximate: "timeline.ageApprox",
  exact: "timeline.age",
  range: "timeline.ageRange",
} as const;

export const useAgeLabel = (): ((age: TimelineAge) => string) => {
  const { t } = useTranslation("persons");
  return (age) =>
    t(AGE_KEY[ageStyleOf(age)], {
      // Lets a language tell "1 año" from "2 años"; German abbreviates.
      count: age.years,
      max: age.maxYears,
      min: age.minYears,
      years: age.years,
    });
};
