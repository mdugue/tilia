import { create } from "zustand";

import { useTranslation } from "../../i18n";
import { usePlayheadValue } from "../../lib/playhead";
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
  const { t } = useTranslation("graph");
  const editing = useTreeEditing();
  const byYears = useLivesByYears();
  const open = useYearsOpen((state) => state.open);
  const clock = useFamilyClock();
  const { lives, playhead, span, timed } = clock;
  const living = usePlayheadValue(playhead, (head) => {
    if (!head.isPlaying() && !timed) {
      return 0;
    }
    const year = Math.floor(head.now());
    let count = 0;
    for (const { from, to } of lives) {
      count += Math.floor(from) <= year && Math.floor(to) >= year ? 1 : 0;
    }
    return count;
  });
  if (editing || !span || !(byYears || open || timed)) {
    return null;
  }
  return (
    <TimeBar
      lives={lives}
      onAllTimes={clock.allTimes}
      onPause={clock.pause}
      onPlay={clock.play}
      onYear={clock.seek}
      onYearChosen={clock.choose}
      playhead={playhead}
      span={span}
      summary={
        timed
          ? t("map.summaryYear", { count: living })
          : t("map.summary", { count: lives.length })
      }
      timed={timed}
    />
  );
};
