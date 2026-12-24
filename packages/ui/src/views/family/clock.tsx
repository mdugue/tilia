import {
  createContext,
  use,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";

import { createPlayhead } from "../../lib/playhead";
import type { Playhead } from "../../lib/playhead";
import { useSnapshot } from "../../state/app";
import { lastingLook, useRoute } from "../../state/router";
import { useFamilyFilter } from "./filter";
import { allYearsOf } from "./rows";
import { setFamilyYear } from "./year";
import { spanOf } from "./years";
import type { Span, Years } from "./years";

/*
 * One year for every lens (ADR 020): the clock the bar of years plays, the
 * map lets people travel by, the time draws its line at, and the pictures
 * around a person turn pale by.
 */

/** The whole time of a family takes about this long to play, in seconds. */
const PLAY_SECONDS = 40;
/** A short time is not stretched: at least so many years a second. */
const MIN_PACE = 4;
/** How long somebody is on the way on the map, in seconds of playing. */
const WAY_SECONDS = 1.1;

/** Whether the lenses look at a year, and the clock that says which. */
const useClock = (span: Span | null) => {
  const { year: asked } = lastingLook(useRoute());
  const [timed, setTimed] = useState(asked !== undefined);
  const from = span?.from ?? 0;
  const to = span?.to ?? 0;
  const pace = Math.max(MIN_PACE, (to - from) / PLAY_SECONDS);
  const [seen, setSeen] = useState(asked);
  // Back, Forward and a link name another moment than the one shown.
  if (seen !== asked) {
    setSeen(asked);
    setTimed(asked !== undefined);
  }
  const playhead = useMemo(
    () =>
      createPlayhead({
        from,
        // The years are over: what they added up to is all times.
        onEnd: () => {
          setTimed(false);
          setFamilyYear(null);
        },
        perSecond: pace,
        to,
      }),
    [from, to, pace]
  );
  const last = useRef<{ asked?: number; playhead: Playhead } | null>(null);
  useLayoutEffect(() => {
    const before = last.current;
    last.current = { asked, playhead };
    if (before === null || before.asked !== asked) {
      // The address says when; it also follows the clock (`setFamilyYear`).
      if (asked === undefined || Math.floor(playhead.now()) !== asked) {
        playhead.pause();
        playhead.seek(asked ?? from);
      }
    } else if (before.playhead !== playhead && timed) {
      // Another filter has other years; the moment stays.
      playhead.seek(before.playhead.now());
      setFamilyYear(playhead.now());
    }
  }, [asked, playhead, from, timed]);
  useLayoutEffect(
    () => () => {
      playhead.pause();
    },
    [playhead]
  );
  return useMemo(() => {
    const seek = (year: number) => {
      setTimed(true);
      playhead.seek(year);
    };
    return {
      allTimes: () => {
        playhead.pause();
        playhead.seek(from);
        setTimed(false);
        setFamilyYear(null);
      },
      choose: (year: number) => {
        seek(year);
        if (!playhead.isPlaying()) {
          setFamilyYear(year);
        }
      },
      pause: () => {
        playhead.pause();
        setFamilyYear(playhead.now());
      },
      play: () => {
        if (!timed) {
          playhead.seek(from);
        }
        setTimed(true);
        playhead.play();
      },
      playhead,
      seek,
      timed,
      wayYears: pace * WAY_SECONDS,
    };
  }, [playhead, from, pace, timed]);
};

export type Clock = ReturnType<typeof useClock> & {
  /** `null` when nobody who matches has a date. */
  span: Span | null;
  /** The years of everybody who matches and has any. */
  lives: readonly Years[];
};

const ClockContext = createContext<Clock | null>(null);

export const useFamilyClock = (): Clock => {
  const clock = use(ClockContext);
  if (!clock) {
    throw new Error("useFamilyClock outside of ClockProvider");
  }
  return clock;
};

export const ClockProvider = ({ children }: { children: ReactNode }) => {
  const snapshot = useSnapshot();
  const { matching } = useFamilyFilter();
  const lives = useMemo(() => {
    const years = allYearsOf(snapshot);
    return matching.flatMap(({ id }) => years.get(id) ?? []);
  }, [snapshot, matching]);
  const span = useMemo(() => spanOf(lives), [lives]);
  const clock = useClock(span);
  const value = useMemo(
    () => ({ ...clock, lives, span }),
    [clock, lives, span]
  );
  return <ClockContext value={value}>{children}</ClockContext>;
};
