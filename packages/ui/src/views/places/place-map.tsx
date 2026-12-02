import type { Place } from "@tilia/core";
import { useMemo } from "react";

import { coordinatesOf } from "../../components/map/geo";
import type { MapPoint } from "../../components/map/map-canvas";
import { MapFrame } from "../../components/map/map-frame";
import { RecordBlock } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";

const MAX_NEIGHBOURS = 200;

/**
 * The place on a map, with the places inside it as small dots that lead to
 * their own pages. Says so when only an enclosing place has coordinates.
 */
export const PlaceMap = ({ place }: { place: Place }) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const own = useMemo(
    () => coordinatesOf(snapshot, place.id),
    [snapshot, place.id]
  );
  const points = useMemo((): MapPoint[] => {
    if (!own) {
      return [];
    }
    const inside = (snapshot.placeChildren.get(place.id) ?? [])
      .filter((child) => child.lat !== null && child.lng !== null)
      .slice(0, MAX_NEIGHBOURS)
      .map((child): MapPoint => ({
        approximate: false,
        badge: "",
        key: child.id,
        lat: child.lat ?? 0,
        lng: child.lng ?? 0,
        title: child.name,
        tone: "minor",
      }));
    return [
      ...inside,
      {
        approximate: own.approximate,
        badge: "",
        key: place.id,
        lat: own.lat,
        lng: own.lng,
        title: place.name,
        tone: "main",
      },
    ];
  }, [snapshot, place, own]);

  if (!own) {
    return (
      <RecordBlock>
        <p className="border-border text-muted-foreground rounded-2xl border border-dashed px-4 py-6 text-center text-sm">
          {t("map.none")}
        </p>
      </RecordBlock>
    );
  }
  return (
    <RecordBlock>
      <div className="flex flex-col gap-1.5">
        <MapFrame
          className="h-72"
          label={t("map.label", { name: place.name })}
          onSelect={(key) => {
            if (key !== place.id) {
              navigate({ id: key, view: "places" });
            }
          }}
          points={points}
        />
        {own.approximate ? (
          <p className="text-muted-foreground text-xs">
            {t("map.approximate")}
          </p>
        ) : null}
      </div>
    </RecordBlock>
  );
};
