import { useMemo, useState } from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import { buildJourney } from "./geo";
import type { PlaceVisit } from "./geo";
import type { MapPoint } from "./map-canvas";
import { MapFrame } from "./map-frame";

interface JourneyMapProps {
  visits: readonly PlaceVisit[];
  label: string;
  /** Shown instead of the map while no visit has a place with coordinates. */
  empty: string;
  className?: string;
  /** In a narrow column: the stops below one another. */
  narrow?: boolean;
}

/**
 * A life on a map: numbered stops in chronological order, the way between
 * them as a dashed line, and the same stops as a list underneath. Map and
 * list select each other.
 */
export const JourneyMap = ({
  visits,
  label,
  empty,
  className,
  narrow = false,
}: JourneyMapProps) => {
  const { t } = useTranslation();
  const snapshot = useSnapshot();
  const labels = useLabels();
  const [selected, setSelected] = useState<string | null>(null);
  const journey = useMemo(
    () => buildJourney(snapshot, visits),
    [snapshot, visits]
  );
  const points = useMemo(
    () =>
      journey.stops.map((stop): MapPoint => ({
        approximate: stop.approximate,
        badge: String(stop.number),
        key: stop.placeId,
        lat: stop.lat,
        lng: stop.lng,
        title: `${stop.number}. ${labels.place(stop.placeId, 2)}`,
        tone: "main",
      })),
    [journey, labels]
  );

  if (journey.stops.length === 0) {
    return <p className="text-muted-foreground text-sm">{empty}</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      <MapFrame
        className={className}
        label={label}
        onSelect={setSelected}
        path={journey.path}
        points={points}
        selectedKey={selected}
      />
      <ol className={`grid gap-x-6 gap-y-1 ${narrow ? "" : "sm:grid-cols-2"}`}>
        {journey.stops.map((stop) => (
          <li key={stop.placeId}>
            <button
              aria-pressed={selected === stop.placeId}
              className="hover:bg-muted aria-pressed:bg-accent-soft -mx-2 flex w-[calc(100%+1rem)] items-start gap-2.5 rounded-lg px-2 py-1.5 text-start"
              onClick={() => {
                setSelected(selected === stop.placeId ? null : stop.placeId);
              }}
              type="button"
            >
              <span
                aria-hidden="true"
                className="tilia-map-pin mt-0.5 shrink-0"
                data-approximate={stop.approximate ? "" : undefined}
                data-tone="main"
              >
                {stop.number}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium">
                  {labels.place(stop.placeId, 2)}
                </span>
                <span className="text-muted-foreground text-xs">
                  {stop.visits
                    .map((visit) =>
                      [visit.title, visit.when].filter(Boolean).join(" ")
                    )
                    .join(" · ")}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
      {journey.unplaced > 0 ? (
        <p className="text-muted-foreground text-xs">
          {t("map.unplaced", { count: journey.unplaced })}
        </p>
      ) : null}
    </div>
  );
};
