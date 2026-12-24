import { create } from "zustand";

import { lensOf, useRoute } from "../../state/router";
import { useTreeEditing } from "../tree/root";
import { useFamilyClock } from "./clock";
import { TimeBar } from "./time-bar";

/** Opened by hand, for lenses that do not live by the years. */
export const useYearsOpen = create<{ open: boolean }>(() => ({ open: false }));

/** The map and the time always have their years under them. */
export const useLivesByYears = (): boolean => {
  const lens = lensOf(useRoute());
  return lens === "map" || lens === "time";
};

/** The years, under every lens at the same place: one year for all of them. */
export const YearBar = () => {
  const editing = useTreeEditing();
  const byYears = useLivesByYears();
  const open = useYearsOpen((state) => state.open);
  const clock = useFamilyClock();
  const { span, timed } = clock;
  if (editing || !span || !(byYears || open || timed)) {
    return null;
  }
  return <TimeBar clock={clock} span={span} />;
};
