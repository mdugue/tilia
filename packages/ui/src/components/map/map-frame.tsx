import { MapPinOffIcon } from "lucide-react";
import { lazy, Suspense, useState } from "react";

import type { MapCanvasProps } from "./map-canvas";
import { useNoTiles, useScheme } from "./tiles";

// MapLibre is large; only pages that show a map pay for it.
// oxlint-disable-next-line promise/prefer-await-to-then -- React.lazy takes a promise factory
const MapCanvas = lazy(async () => await import("./map-canvas"));

type MapFrameProps = Omit<MapCanvasProps, "scheme" | "onError"> & {
  /** Tailwind height classes; the frame fills its width. */
  className?: string;
  /** What can be done on the map, said below it while there is one. */
  hint?: string;
};

/**
 * A map in a rounded frame. Tiles come from the network, so the frame
 * explains itself instead when maps are switched off, the device is offline
 * or the map cannot start (no WebGL).
 */
export const MapFrame = ({
  className = "h-64",
  hint,
  ...canvas
}: MapFrameProps) => {
  const scheme = useScheme();
  const [failed, setFailed] = useState(false);
  const reason = useNoTiles(failed);

  return (
    <>
      <div
        className={`border-border bg-muted relative isolate overflow-hidden rounded-2xl border ${className}`}
      >
        {reason ? (
          <p className="text-muted-foreground absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-sm">
            <MapPinOffIcon aria-hidden="true" className="size-5" />
            {reason}
          </p>
        ) : (
          <Suspense fallback={null}>
            <MapCanvas
              {...canvas}
              onError={() => {
                setFailed(true);
              }}
              scheme={scheme}
            />
          </Suspense>
        )}
      </div>
      {hint && !reason ? (
        <p className="text-muted-foreground text-xs">{hint}</p>
      ) : null}
    </>
  );
};
