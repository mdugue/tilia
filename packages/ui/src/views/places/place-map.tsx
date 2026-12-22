import { usePreference } from "@ui-sdk/react/preferences";
import type { Place } from "@urahn/core";
import { useMemo } from "react";

import { coordinatesOf } from "../../components/map/geo";
import type { MapPoint } from "../../components/map/map-canvas";
import { MapFrame } from "../../components/map/map-frame";
import { RecordBlock } from "../../components/record-page";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { navigate } from "../../state/router";
import { mapsPreference } from "../../state/settings";
import type { Position } from "./position";

const MAX_NEIGHBOURS = 200;

interface PlaceMapProps {
  place: Place;
  /** Where the page says it lies, a draft included; null for nowhere yet. */
  location: Position | null;
  /** While editing: the pin was put on the map or moved. */
  onPut?: (at: Position) => void;
}

/**
 * The place on a map, with the places inside it as small dots that lead to
 * their own pages. Says so when only an enclosing place has coordinates.
 * While editing, the place is put on the map by a click and its pin moved.
 */
export const PlaceMap = ({ place, location, onPut }: PlaceMapProps) => {
  const { t } = useTranslation("places");
  const snapshot = useSnapshot();
  const { value: maps } = usePreference(mapsPreference);
  const lat = location?.lat ?? null;
  const lng = location?.lng ?? null;
  const own = useMemo(() => {
    if (lat !== null && lng !== null) {
      return { approximate: false, lat, lng };
    }
    const around = coordinatesOf(snapshot, place.parentId);
    return around ? { ...around, approximate: true } : null;
  }, [snapshot, place.parentId, lat, lng]);
  const points = useMemo((): MapPoint[] => {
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
    return own
      ? [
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
        ]
      : inside;
  }, [snapshot, place, own]);
  const isExact = own !== null && !own.approximate;

  let note = own?.approximate ? t("map.approximate") : null;
  if (onPut && maps === "on") {
    note = t(isExact ? "map.move" : "map.put");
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
          put={onPut ? { key: place.id, onPut } : undefined}
        />
        {note ? <p className="text-muted-foreground text-xs">{note}</p> : null}
      </div>
    </RecordBlock>
  );
};
