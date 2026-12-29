import { useEffect, useRef } from "react";

import type { GeoPoint } from "./camera";
import { MapItem } from "./items";
import { LABEL, thinLabels } from "./labels";
import { MapPin, useStage } from "./map-stage";

export interface NamedPin {
  key: string;
  at: GeoPoint;
  /** Said beside the pin, as far as there is room. */
  name: string;
  /** The whole name: for a pointer that rests on it, and read aloud. */
  title: string;
  /** A number in the pin; without one it is a dot. */
  number?: number;
  /** Only a place around it is on the map. */
  isApproximate?: boolean;
}

interface NamedPinsProps {
  pins: readonly NamedPin[];
  marked: string | null;
  onPress: (key: string) => void;
  /** Pins that stay pressed until they are pressed again. */
  toggles?: boolean;
}

/** Places with their names; where names would meet, the later one waits. */
export const NamedPins = ({
  pins,
  marked,
  onPress,
  toggles = false,
}: NamedPinsProps) => {
  const view = useStage();
  const ref = useRef<HTMLDivElement>(null);
  useEffect((): (() => void) | undefined => {
    const element = ref.current;
    if (!element) {
      return undefined;
    }
    const thin = () => {
      thinLabels(view, element);
    };
    thin();
    return view.subscribe(thin);
    // New pins bring new names to weigh against each other.
    // oxlint-disable-next-line react/exhaustive-deps, react/exhaustive-effect-dependencies
  }, [view, pins]);
  return (
    <div ref={ref}>
      {pins.map(({ at, isApproximate, key, name, number, title }, index) => {
        const isMarked = marked === key;
        return (
          <MapPin at={at} className={isMarked ? "z-2" : "z-1"} key={key}>
            <MapItem
              aria-label={number === undefined ? title : `${number}. ${title}`}
              aria-pressed={toggles ? isMarked : undefined}
              className="urahn-map-stop"
              data-marked={isMarked ? "" : undefined}
              lead={index === 0}
              onClick={() => {
                onPress(key);
              }}
              title={title}
              value={key}
            >
              <span
                className="urahn-map-pin"
                data-approximate={isApproximate ? "" : undefined}
                data-tone={number === undefined ? "minor" : "main"}
              >
                {number}
              </span>
              <span className="urahn-map-name" {...{ [LABEL]: "" }}>
                {name}
              </span>
            </MapItem>
          </MapPin>
        );
      })}
    </div>
  );
};
