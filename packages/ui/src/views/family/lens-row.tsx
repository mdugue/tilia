import { Toggle } from "@ui-sdk/react/toggle";

import { filterOf, toggleValue } from "../../components/filters/model";
import type { ActiveFilter } from "../../components/filters/model";
import { useLocale, useTranslation } from "../../i18n";
import { isTreeForm, pictureOf, useRoute } from "../../state/router";
import { useTreeEditing } from "../tree/root";
import { useFamilyFilter } from "./filter";
import { stemColour, stemsOf } from "./stems";
import { TreeFormMenu } from "./tree-form";

/** Whether the lens shows everybody, in the colours of the surnames. */
const useEverybody = (): boolean => {
  const picture = pictureOf(useRoute());
  return picture === "all" || picture === "map" || picture === "time";
};

/** The surnames filtered for, where the filter names what to show. */
const namesIn = (filters: readonly ActiveFilter[]): readonly string[] => {
  const chosen = filterOf(filters, "surname");
  return chosen?.kind === "values" && chosen.op === "is" ? chosen.values : [];
};

/** Whether the pressed names say all there is to say about that filter. */
export const useStemsFilter = (): boolean => {
  const everybody = useEverybody();
  const { context, rows } = useFamilyFilter();
  const names = namesIn(context.filters);
  const known = new Set(stemsOf(rows).stems.map(({ surname }) => surname));
  return (
    everybody && names.length > 0 && names.every((name) => known.has(name))
  );
};

/**
 * What the colours mean where everybody is shown, and the way to one name:
 * a press shows only them, in every lens, and a second one all again.
 */
const StemBar = () => {
  const { t } = useTranslation("graph");
  const locale = useLocale();
  const { context, rows } = useFamilyFilter();
  const { stems } = stemsOf(rows);
  const names = namesIn(context.filters);
  if (stems.length === 0) {
    return null;
  }
  return (
    <fieldset
      aria-label={t("stems.label")}
      className="urahn-scroll flex min-w-0 flex-1 [scrollbar-width:none] items-center gap-1.5 overflow-x-auto px-1 py-1"
    >
      {stems.map(({ count, surname }, stem) => (
        <Toggle
          className="shrink-0 rounded-full max-md:h-7 max-md:px-2.5"
          key={surname}
          onPressedChange={() => {
            context.onChange((filters) => {
              const next = toggleValue(
                names.length > 0
                  ? filters
                  : filters.filter(({ field }) => field !== "surname"),
                "surname",
                surname
              );
              const own = filterOf(next, "surname");
              return own?.kind === "values" && own.values.length === 0
                ? next.filter((filter) => filter !== own)
                : next;
            });
          }}
          pressed={names.includes(surname)}
        >
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full"
            style={{ background: stemColour(stem) }}
          />
          {surname}
          <span className="text-muted-foreground text-xs font-normal tabular-nums">
            {count.toLocaleString(locale)}
          </span>
        </Toggle>
      ))}
    </fieldset>
  );
};

/**
 * The second line of the toolbar: what belongs to the lens itself, where
 * the list has its groups and views: the form of the tree, the surnames.
 */
export const LensRow = () => {
  const picture = pictureOf(useRoute());
  const editing = useTreeEditing();
  const inTree = isTreeForm(picture);
  const everybody = useEverybody() && !editing;
  if (!(inTree || everybody)) {
    return null;
  }
  return (
    <div className="flex min-w-0 basis-full items-center gap-2">
      {inTree ? <TreeFormMenu /> : null}
      {everybody ? <StemBar /> : null}
    </div>
  );
};
