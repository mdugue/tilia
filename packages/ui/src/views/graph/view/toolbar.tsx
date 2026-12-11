import { Button } from "@ui-sdk/react/button";
import { Toggle } from "@ui-sdk/react/toggle";
import { RotateCcwIcon } from "lucide-react";

import { useTranslation } from "../../../i18n";
import {
  resetBranches,
  setIncludeCircle,
  setIncludePartners,
  setIncludeSiblings,
  useGraphLook,
} from "./state";

/** Phone-sized touch targets; no effect from `md` upwards. */
const TOUCH = "max-md:min-h-11 max-md:min-w-11";

/** What the family graph shows beyond its opened and closed branches. */
export const ViewOptions = () => {
  const { t } = useTranslation("graph");
  const { expanded, includeSiblings, includePartners, includeCircle } =
    useGraphLook();
  const hasExpansion = expanded.size > 0;
  return (
    <>
      <Toggle
        className={TOUCH}
        pressed={includeSiblings}
        onPressedChange={(pressed) => {
          setIncludeSiblings(pressed);
        }}
      >
        {t("toolbar.siblings")}
      </Toggle>
      <Toggle
        className={TOUCH}
        pressed={includePartners}
        onPressedChange={(pressed) => {
          setIncludePartners(pressed);
        }}
      >
        {t("toolbar.partners")}
      </Toggle>
      <Toggle
        className={TOUCH}
        pressed={includeCircle}
        onPressedChange={(pressed) => {
          setIncludeCircle(pressed);
        }}
      >
        {t("toolbar.circle")}
      </Toggle>
      <Button
        className={TOUCH}
        data-variant="ghost"
        disabled={!hasExpansion}
        focusableWhenDisabled
        onClick={() => {
          resetBranches();
        }}
      >
        <RotateCcwIcon aria-hidden="true" />
        {t("toolbar.reset")}
      </Button>
    </>
  );
};
