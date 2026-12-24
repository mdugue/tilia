import { usePreference } from "@ui-sdk/react/preferences";
import { useSyncExternalStore } from "react";

import { useTranslation } from "../../i18n";
import { useMediaQuery } from "../../lib/use-media-query";
import { mapsPreference, themePreference } from "../../state/settings";

/** Where the map picture comes from (docs/adr/008-maps.md). */
export const STYLE_URL = {
  dark: "https://tiles.openfreemap.org/styles/dark",
  light: "https://tiles.openfreemap.org/styles/positron",
} as const;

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

/** The scheme the page has now, for what cannot read it from the styles. */
export const useScheme = (): "light" | "dark" => {
  const { value } = usePreference(themePreference);
  const systemDark = useMediaQuery("(prefers-color-scheme: dark)");
  if (value === "system") {
    return systemDark ? "dark" : "light";
  }
  return value === "dark" ? "dark" : "light";
};

/** Why there is no map picture, in words; `null` while there can be one. */
export const useNoTiles = (failed: boolean): string | null => {
  const { t } = useTranslation();
  const { value: maps } = usePreference(mapsPreference);
  const online = useOnline();
  if (maps === "off") {
    return t("map.off");
  }
  if (!online) {
    return t("map.offline");
  }
  return failed ? t("map.failed") : null;
};
