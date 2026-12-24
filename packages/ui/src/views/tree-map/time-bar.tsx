import { Button } from "@ui-sdk/react/button";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import { InfinityIcon, PauseIcon, PlayIcon } from "lucide-react";
import { useMemo } from "react";

import { IconButton } from "../../components/icon-button";
import { useTranslation } from "../../i18n";
import { usePlayheadValue } from "../../lib/playhead";
import { livingAt, livingCurve } from "./lives";
import type { Life, Span } from "./lives";
import { halfYearOf } from "./years";
import type { Years } from "./years";

const CURVE_STEPS = 120;
const CURVE_HEIGHT = 24;

/** How many were alive over the years, as a hill above the slider. */
const Curve = ({ lives, span }: { lives: readonly Life[]; span: Span }) => {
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

/** How many are on the map: of all times, or alive at the moment. */
const Summary = ({
  lives,
  years,
}: {
  lives: readonly Life[];
  years: Years;
}) => {
  const { t } = useTranslation("graph");
  const { playhead, timed } = years;
  const living = usePlayheadValue(playhead, (head) =>
    timed ? livingAt(lives, halfYearOf(head)) : 0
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
 * The years of a map, under it: play them, go to one, or see all times at
 * once. It belongs to the picture and stays with it in the full view.
 */
export const TimeBar = ({
  lives,
  span,
  years,
}: {
  lives: readonly Life[];
  span: Span;
  years: Years;
}) => {
  const { allTimes, choose, pause, play, playhead, seek, timed } = years;
  const { t } = useTranslation("graph");
  const playing = usePlayheadValue(playhead, (head) => head.isPlaying());
  const year = usePlayheadValue(playhead, (head) => Math.floor(head.now()));
  const Icon = playing ? PauseIcon : PlayIcon;
  return (
    <div className="urahn-time-bar" data-timed={timed ? "" : undefined}>
      <IconButton
        className="urahn-time-play"
        data-variant="solid"
        label={playing ? t("common:map.journey.pause") : t("map.play")}
        onClick={playing ? pause : play}
      >
        <Icon aria-hidden="true" />
      </IconButton>
      <div className="flex w-36 shrink-0 flex-col max-md:w-auto max-md:flex-1">
        <span className="font-display text-xl leading-tight font-semibold tracking-tight tabular-nums">
          {timed ? year : t("map.allTimes")}
        </span>
        <Summary lives={lives} years={years} />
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
          value={timed ? year : span.from}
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
