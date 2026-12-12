import { Button } from "@ui-sdk/react/button";
import { GlobeIcon } from "lucide-react";

import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import type { Region } from "./logic";

/** The choice that shows every region at once. */
export const WORLD = "world";

/**
 * Where on the map to look: home, each region overseas with the number of
 * family living there in the chosen year, or the whole world. A region
 * appears once someone lives there; two in the same country are told apart
 * by their main place.
 */
export const RegionSwitch = ({
  regions,
  counts,
  chosen,
  onChoose,
}: {
  regions: readonly Region[];
  counts: readonly number[];
  chosen: string;
  onChoose: (key: string) => void;
}) => {
  const { t } = useTranslation("atlas");
  const snapshot = useSnapshot();
  const names = new Map<string, number>();
  for (const region of regions) {
    names.set(region.name, (names.get(region.name) ?? 0) + 1);
  }
  const labelOf = (region: Region): string => {
    const place = snapshot.places.get(region.heartId)?.name ?? "";
    if (!region.name) {
      return place;
    }
    return (names.get(region.name) ?? 0) > 1 && place
      ? `${place}, ${region.name}`
      : region.name;
  };
  return (
    <fieldset className="absolute start-3 top-3 m-0 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-1.5 border-0 p-0">
      <legend className="sr-only">{t("regions")}</legend>
      {regions.map((region, index) => {
        const count = counts[index] ?? 0;
        const selected = region.key === chosen;
        if (count === 0 && !selected && index > 0) {
          return null;
        }
        return (
          <Button
            aria-pressed={selected}
            className="h-8 shadow-sm"
            data-variant={selected ? "solid" : undefined}
            key={region.key}
            onClick={() => {
              onChoose(region.key);
            }}
          >
            {labelOf(region)}
            <span className="tabular-nums opacity-70">{count}</span>
          </Button>
        );
      })}
      <Button
        aria-pressed={chosen === WORLD}
        className="h-8 shadow-sm"
        data-variant={chosen === WORLD ? "solid" : undefined}
        onClick={() => {
          onChoose(WORLD);
        }}
      >
        <GlobeIcon aria-hidden="true" />
        {t("world")}
      </Button>
    </fieldset>
  );
};
