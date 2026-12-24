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
import type { Playhead } from "../../lib/playhead";
import { livingCurve } from "./lives";
import type { Life, Span } from "./lives";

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

interface TimeBarProps {
  playhead: Playhead;
  span: Span;
  lives: readonly Life[];
  /** Whether the map shows one year, not all times. */
  timed: boolean;
  /** What is on the map, in a few words. */
  summary: string;
  onPlay: () => void;
  onPause: () => void;
  /** The hand is on the slider: every year on the way is shown. */
  onYear: (year: number) => void;
  /** The hand let go: the map stays at this year. */
  onYearChosen: (year: number) => void;
  onAllTimes: () => void;
}

/**
 * The years of a map, under it: play them, go to one, or see all times at
 * once. It belongs to the picture and stays with it in the full view.
 */
export const TimeBar = ({
  playhead,
  span,
  lives,
  timed,
  summary,
  onPlay,
  onPause,
  onYear,
  onYearChosen,
  onAllTimes,
}: TimeBarProps) => {
  const { t } = useTranslation("graph");
  const playing = usePlayheadValue(playhead, (head) => head.isPlaying());
  const year = usePlayheadValue(playhead, (head) => Math.floor(head.now()));
  const Icon = playing ? PauseIcon : PlayIcon;
  return (
    <div className="urahn-time-bar" data-timed={timed ? "" : undefined}>
      <IconButton
        className="urahn-time-play"
        data-variant="solid"
        label={playing ? t("map.pause") : t("map.play")}
        onClick={playing ? onPause : onPlay}
      >
        <Icon aria-hidden="true" />
      </IconButton>
      <div className="flex w-36 shrink-0 flex-col max-md:w-auto max-md:flex-1">
        <span className="font-display text-xl leading-tight font-semibold tracking-tight tabular-nums">
          {timed ? year : t("map.allTimes")}
        </span>
        <span className="text-muted-foreground truncate text-xs tabular-nums">
          {summary}
        </span>
      </div>
      <div className="urahn-time-years">
        <Curve lives={lives} span={span} />
        <Slider
          // A year is read as a year: 1850, not 1.850.
          format={String}
          max={span.to}
          min={span.from}
          onValueChange={onYear}
          onValueCommit={onYearChosen}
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
        onClick={onAllTimes}
      >
        <InfinityIcon aria-hidden="true" />
        <span>{t("map.allTimes")}</span>
      </Button>
    </div>
  );
};
