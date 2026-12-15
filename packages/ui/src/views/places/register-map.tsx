import { Toggle } from "@ui-sdk/react/toggle";
import { useMemo, useState } from "react";

import type { MapPoint } from "../../components/map/map-canvas";
import { MapFrame } from "../../components/map/map-frame";
import { useLocale, useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import type { PlaceNode } from "./tree";

/** Places drawn larger: where most of the family was. */
const MAIN_PINS = 8;

interface Region {
  root: PlaceNode;
  keys: string[];
}

/**
 * The places of the register on a map, one dot for each place where
 * something happened. The map shows the country where most persons were;
 * the others are a click below it. The row under the pointer marks its dot.
 */
export const RegisterMap = ({
  roots,
  highlighted,
  onSelect,
}: {
  roots: readonly PlaceNode[];
  highlighted: string | null;
  onSelect: (id: string) => void;
}) => {
  const { t } = useTranslation("places");
  const locale = useLocale();
  const snapshot = useSnapshot();
  const { points, regions } = useMemo(() => {
    const found: { node: PlaceNode; lat: number; lng: number }[] = [];
    const byRoot: Region[] = [];
    for (const root of roots) {
      const keys: string[] = [];
      const visit = (node: PlaceNode): void => {
        const place = snapshot.places.get(node.id);
        if (
          node.ownEvents > 0 &&
          place &&
          place.lat !== null &&
          place.lng !== null
        ) {
          found.push({ lat: place.lat, lng: place.lng, node });
          keys.push(node.id);
        }
        for (const child of node.children) {
          visit(child);
        }
      };
      visit(root);
      if (keys.length > 0) {
        byRoot.push({ keys, root });
      }
    }
    const main = new Set(
      found
        .toSorted((a, b) => b.node.persons - a.node.persons)
        .slice(0, MAIN_PINS)
        .map((entry) => entry.node.id)
    );
    return {
      points: found.map(({ node, lat, lng }): MapPoint => ({
        approximate: false,
        badge: "",
        key: node.id,
        lat,
        lng,
        title: node.name,
        tone: main.has(node.id) ? "main" : "minor",
      })),
      regions: byRoot.toSorted((a, b) => b.root.persons - a.root.persons),
    };
  }, [roots, snapshot]);
  const [chosen, setChosen] = useState<string | null>(null);
  const region =
    regions.find((entry) => entry.root.id === chosen) ?? regions[0] ?? null;

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 p-3">
      <MapFrame
        className="min-h-0 flex-1"
        frameKeys={region?.keys}
        label={t("map.all")}
        onSelect={onSelect}
        points={points}
        selectedKey={highlighted}
      />
      {regions.length > 1 ? (
        <fieldset
          aria-label={t("map.regions")}
          className="flex flex-wrap items-center gap-1.5"
        >
          {regions.map((entry) => (
            <Toggle
              className="rounded-full"
              key={entry.root.id}
              onPressedChange={() => {
                setChosen(entry.root.id);
              }}
              pressed={entry === region}
            >
              {entry.root.name}
              <span className="text-muted-foreground text-xs font-normal tabular-nums">
                {entry.keys.length.toLocaleString(locale)}
              </span>
            </Toggle>
          ))}
        </fieldset>
      ) : null}
    </div>
  );
};
