import { Button } from "@ui-sdk/react/button";
import { useMemo } from "react";

import { updateRegisterFilter } from "../../components/filters/store";
import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { PERSONS_REGISTER } from "./filters";
import { spellingVariants } from "./spellings";

/**
 * "Also spelled: Mayer 12 · Meyr 3" under the search box. A press searches
 * for that spelling instead.
 */
export const SpellingHints = ({ query }: { query: string }) => {
  const { t } = useTranslation("registers");
  const locale = useLocale();
  const snapshot = useSnapshot();
  const variants = useMemo(
    () => spellingVariants(snapshot, query, locale),
    [snapshot, query, locale]
  );
  if (variants.length === 0) {
    return null;
  }
  return (
    <div className="flex basis-full flex-wrap items-center gap-1.5 text-sm">
      <span className="text-muted-foreground">
        {t("persons.spellings.label")}
      </span>
      {variants.map((variant) => (
        <Button
          aria-label={t("persons.spellings.use", {
            count: variant.count,
            spelling: variant.spelling,
          })}
          key={variant.spelling}
          onClick={() => {
            updateRegisterFilter(PERSONS_REGISTER, { query: variant.query });
          }}
        >
          {variant.spelling}
          <span
            aria-hidden="true"
            className="text-muted-foreground tabular-nums"
          >
            {variant.count.toLocaleString(locale)}
          </span>
        </Button>
      ))}
    </div>
  );
};
