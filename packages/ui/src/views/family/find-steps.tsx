import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { useEffect, useRef } from "react";

import { IconButton } from "../../components/icon-button";
import { useLocale, useTranslation } from "../../i18n";
import { currentRoute } from "../../state/router";
import { showInTree, useTreeRootId } from "../tree/root";
import { useFamilyFilter, useFamilyQuery } from "./filter";

type Step = 1 | -1;

/**
 * From one person searched for to the next, as in a page that is searched:
 * each is put in the centre, whichever picture is shown.
 */
export const useFindSteps = () => {
  const rootId = useTreeRootId();
  const { canReset, visible, year } = useFamilyFilter();
  const { settled } = useFamilyQuery();
  const waiting = useRef<Step | null>(null);
  const at = visible.findIndex(({ id }) => id === rootId);
  const go = (by: Step) => {
    // Pressed twice, faster than the picture follows: on from the address.
    const route = currentRoute();
    const centre = (route.view === "family" && route.id) || rootId;
    const here = visible.findIndex(({ id }) => id === centre);
    // From outside, forward leads to the first and back to the last.
    const from = here === -1 && by === -1 ? 0 : here;
    const next = visible.at((from + by) % visible.length);
    if (next && next.id !== centre) {
      showInTree(next.id);
    }
  };
  const step = (by: Step) => {
    if (settled) {
      go(by);
    } else {
      waiting.current = by;
    }
  };
  // Enter right after the last letter means the persons that text finds.
  useEffect(() => {
    const by = waiting.current;
    if (settled && by !== null) {
      waiting.current = null;
      go(by);
    }
  });
  return {
    at,
    count: visible.length,
    searching: (canReset || year !== null) && visible.length > 0,
    step,
  };
};

export const FindSteps = ({
  steps: { at, count, step },
}: {
  steps: ReturnType<typeof useFindSteps>;
}) => {
  const { t } = useTranslation("graph");
  const locale = useLocale();
  const alone = count === 1 && at === 0;
  return (
    <span className="urahn-appear flex shrink-0 items-center">
      <span className="text-muted-foreground px-1 text-xs whitespace-nowrap tabular-nums">
        {at === -1 ? "–" : (at + 1).toLocaleString(locale)} /{" "}
        {count.toLocaleString(locale)}
      </span>
      <IconButton
        data-variant="ghost"
        disabled={alone}
        label={t("found.previous")}
        onClick={() => {
          step(-1);
        }}
      >
        <ChevronUpIcon aria-hidden="true" />
      </IconButton>
      <IconButton
        data-variant="ghost"
        disabled={alone}
        label={t("found.next")}
        onClick={() => {
          step(1);
        }}
      >
        <ChevronDownIcon aria-hidden="true" />
      </IconButton>
    </span>
  );
};
