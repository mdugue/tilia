import { Button } from "@ui-sdk/react/button";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";

import { updateRegisterFilter } from "../../components/filters/store";
import { useSnapshot } from "../../state/app";
import { PERSONS_REGISTER } from "./filters";
import { spellingVariants } from "./spellings";

/**
 * "Also spelled: Mayer 12 · Meyr 3" under the search box. A press searches
 * for that spelling instead.
 */
export const SpellingHints = ({ query }: { query: string }) => {
  const { t, i18n } = useTranslation("registers");
  const snapshot = useSnapshot();
  const variants = useMemo(
    () => spellingVariants(snapshot, query),
    [snapshot, query]
  );
  if (variants.length === 0) {
    return null;
  }
  const count = new Intl.NumberFormat(i18n.language);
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
            {count.format(variant.count)}
          </span>
        </Button>
      ))}
    </div>
  );
};
