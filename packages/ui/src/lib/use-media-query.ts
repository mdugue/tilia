import { useSyncExternalStore } from "react";

export const MOBILE_QUERY = "(max-width: 767px)";

export const useMediaQuery = (query: string): boolean =>
  useSyncExternalStore(
    (onChange) => {
      const list = globalThis.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => {
        list.removeEventListener("change", onChange);
      };
    },
    () => globalThis.matchMedia(query).matches,
    () => false
  );

/** True on phone-sized viewports, where views switch to stacked layouts. */
export const useIsMobile = (): boolean => useMediaQuery(MOBILE_QUERY);
