import { usePreference } from "@ui-sdk/react/preferences";
import { MapPinOffIcon } from "lucide-react";
import { lazy, Suspense, useState, useSyncExternalStore } from "react";

import { useTranslation } from "../../i18n";
import { useMediaQuery } from "../../lib/use-media-query";
import { mapsPreference, themePreference } from "../../state/settings";
import type { MapCanvasProps } from "./map-canvas";

// MapLibre is large; only pages that show a map pay for it.
// oxlint-disable-next-line promise/prefer-await-to-then -- React.lazy takes a promise factory
const MapCanvas = lazy(async () => await import("./map-canvas"));

const subscribeOnline = (onChange: () => void): (() => void) => {
  globalThis.addEventListener("online", onChange);
  globalThis.addEventListener("offline", onChange);
  return () => {
    globalThis.removeEventListener("online", onChange);
    globalThis.removeEventListener("offline", onChange);
  };
};

const useOnline = (): boolean =>
  useSyncExternalStore(
    subscribeOnline,
    () => globalThis.navigator.onLine,
    () => true
  );

const useScheme = (): "light" | "dark" => {
  const { value } = usePreference(themePreference);
  const systemDark = useMediaQuery("(prefers-color-scheme: dark)");
  if (value === "system") {
    return systemDark ? "dark" : "light";
  }
  return value === "dark" ? "dark" : "light";
};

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
  const { t } = useTranslation();
  const { value: maps } = usePreference(mapsPreference);
  const online = useOnline();
  const scheme = useScheme();
  const [failed, setFailed] = useState(false);

  let reason: string | null = null;
  if (maps === "off") {
    reason = t("map.off");
  } else if (!online) {
    reason = t("map.offline");
  } else if (failed) {
    reason = t("map.failed");
  }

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
