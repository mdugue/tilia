import { useLayoutEffect, useMemo, useRef, useState } from "react";

import { createPlayhead } from "../../lib/playhead";
import type { Playhead } from "../../lib/playhead";
import { lastingLook, useRoute } from "../../state/router";
import type { Span } from "./lives";
import { setMapYear } from "./settings";

/** The whole time of a family takes about this long to play, in seconds. */
const PLAY_SECONDS = 40;
/** A short time is not stretched: at least so many years a second. */
const MIN_PACE = 4;
/** How long somebody is on the way, in seconds of playing. */
const WAY_SECONDS = 1.1;

/** Who is where is asked twice a year, not at every frame. */
export const halfYearOf = (playhead: Playhead): number =>
  Math.floor(playhead.now() * 2) / 2;

/** Whether the map shows a year, and the clock that says which. */
export const useYears = (span: Span | null) => {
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
        // The years are over: what they added up to is the map of all times.
        onEnd: () => {
          setTimed(false);
          setMapYear(null);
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
      // The address says when; it also follows the clock (`setMapYear`).
      if (asked === undefined || Math.floor(playhead.now()) !== asked) {
        playhead.pause();
        playhead.seek(asked ?? from);
      }
    } else if (before.playhead !== playhead && timed) {
      // Another person has other years; the moment stays.
      playhead.seek(before.playhead.now());
      setMapYear(playhead.now());
    }
  }, [asked, playhead, from, timed]);
  useLayoutEffect(
    () => () => {
      playhead.pause();
    },
    [playhead]
  );
  const seek = (year: number) => {
    setTimed(true);
    playhead.seek(year);
  };
  return {
    allTimes: () => {
      playhead.pause();
      playhead.seek(from);
      setTimed(false);
      setMapYear(null);
    },
    choose: (year: number) => {
      seek(year);
      if (!playhead.isPlaying()) {
        setMapYear(year);
      }
    },
    pause: () => {
      playhead.pause();
      setMapYear(playhead.now());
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
};

export type Years = ReturnType<typeof useYears>;
