import { Button } from "@ui-sdk/react/button";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import { InfinityIcon, PauseIcon, PlayIcon } from "lucide-react";
import { useEffect, useMemo } from "react";

import { IconButton } from "../../components/icon-button";
import { useTranslation } from "../../i18n";
import { usePlayheadValue } from "../../lib/playhead";
import type { Clock } from "./clock";
import { livingAt, livingCurve } from "./years";
import type { Span } from "./years";

const CURVE_STEPS = 120;
const CURVE_HEIGHT = 24;

/** How many were alive over the years, as a hill above the slider. */
const Curve = ({ lives, span }: { lives: readonly Span[]; span: Span }) => {
  const path = useMemo(() => {
    const counts = livingCurve(lives, span, CURVE_STEPS);
    const most = Math.max(1, ...counts);
    const points = counts.map(
      (count, step) => `${step} ${CURVE_HEIGHT * (1 - count / most)}`
    );
    return `M 0 ${CURVE_HEIGHT} L ${points.join(" L ")} L ${CURVE_STEPS} ${CURVE_HEIGHT} Z`;
  }, [lives, span]);
  return (
    <svg
      aria-hidden="true"
      className="fill-muted-foreground/25 block h-6 w-full"
      preserveAspectRatio="none"
      viewBox={`0 0 ${CURVE_STEPS} ${CURVE_HEIGHT}`}
    >
      <path d={path} />
    </svg>
  );
};

/** How many match: of all times, or alive in the year. */
const Summary = ({ lives, playhead, timed }: Clock) => {
  const { t } = useTranslation("graph");
  const living = usePlayheadValue(playhead, (head) =>
    timed ? livingAt(lives, Math.floor(head.now())) : 0
  );
  return (
    <span className="text-muted-foreground truncate text-xs tabular-nums">
      {timed
        ? t("map.summaryYear", { count: living })
        : t("map.summary", { count: lives.length })}
    </span>
  );
};

/**
 * The years under a lens: play them, go to one, or see all times at once.
 * They belong to the picture and stay with it in the full view.
 */
export const TimeBar = ({
  clock,
  isPlayable,
  span,
}: {
  clock: Clock;
  /** A list stands still at a year: rows that come and go cannot be read. */
  isPlayable: boolean;
  span: Span;
}) => {
  const { allTimes, choose, lives, pause, play, playhead, seek, timed } = clock;
  const { t } = useTranslation("graph");
  const playing = usePlayheadValue(playhead, (head) => head.isPlaying());
  const year = usePlayheadValue(playhead, (head) => Math.floor(head.now()));
  const Icon = playing ? PauseIcon : PlayIcon;
  useEffect(() => {
    if (!isPlayable && playhead.isPlaying()) {
      pause();
    }
  }, [isPlayable, pause, playhead]);
  return (
    <div className="urahn-time-bar" data-timed={timed ? "" : undefined}>
      {isPlayable ? (
        <IconButton
          className="urahn-time-play"
          data-variant="solid"
          label={playing ? t("common:map.journey.pause") : t("map.play")}
          onClick={playing ? pause : play}
        >
          <Icon aria-hidden="true" />
        </IconButton>
      ) : null}
      <div className="flex w-36 shrink-0 flex-col max-md:w-auto max-md:flex-1">
        <span className="font-display text-xl leading-tight font-semibold tracking-tight tabular-nums">
          {timed ? year : t("map.allTimes")}
        </span>
        <Summary {...clock} />
      </div>
      <div className="urahn-time-years">
        <Curve lives={lives} span={span} />
        <Slider
          // A year is read as a year: 1850, not 1.850.
          format={String}
          max={span.to}
          min={span.from}
          onValueChange={seek}
          onValueCommit={choose}
          step={1}
          // All times: everything up to today.
          value={timed ? year : span.to}
        >
          <SliderControl>
            <SliderTrack>
              <SliderIndicator />
              <SliderThumb aria-label={t("map.year")} />
            </SliderTrack>
          </SliderControl>
        </Slider>
        <span
          aria-hidden="true"
          className="text-muted-foreground flex justify-between text-xs tabular-nums"
        >
          <span>{span.from}</span>
          <span>{span.to}</span>
        </span>
      </div>
      <Button
        className={`max-md:min-h-11 ${timed ? "" : "invisible"}`}
        data-variant="ghost"
        onClick={allTimes}
      >
        <InfinityIcon aria-hidden="true" />
        <span>{t("map.allTimes")}</span>
      </Button>
    </div>
  );
};
