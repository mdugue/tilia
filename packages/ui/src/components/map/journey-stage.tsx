import { Button } from "@ui-sdk/react/button";
import { PauseIcon, PlayIcon } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";

import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { createPlayhead, usePlayheadValue } from "../../lib/playhead";
import type { Playhead } from "../../lib/playhead";
import { useSnapshot } from "../../state/app";
import { prefersReducedMotion } from "../canvas/canvas";
import { PersonAvatar } from "../person-avatar";
import { traceArc } from "./arcs";
import { arcBetween, arcUntil } from "./camera";
import type { Arc, GeoPoint } from "./camera";
import { buildJourney } from "./geo";
import type { Journey, PlaceVisit } from "./geo";
import {
  eased,
  lengthOf,
  momentAt,
  planJourney,
  shotAt,
  spotAt,
  TURN,
} from "./journey-play";
import type { JourneyPlan } from "./journey-play";
import { MapInk, MapStage, useMapView, useStage } from "./map-stage";
import { NamedPins } from "./named-pins";
import type { NamedPin } from "./named-pins";
import type { DrawMap, Inks, MapView } from "./view";

/** Somebody whose way the map shows. */
interface Traveller {
  personId: string;
}

export interface JourneyVisit extends PlaceVisit {
  /** Which of the travellers were there; the only one when left out. */
  who?: readonly number[];
  /** How old somebody was then, in words. */
  age?: string;
}

interface JourneyStageProps {
  travellers: readonly Traveller[];
  visits: readonly JourneyVisit[];
  /** Accessible name of the map. */
  label: string;
  /** What the button that plays the ways says. */
  playLabel: string;
  className?: string;
  /** The stop something else on the page points at. */
  marked?: string | null;
  /** A stop was pressed or left again. */
  onMark?: (placeId: string | null) => void;
  /** The visit the traveller is at while the ways are played. */
  onVisit?: (key: string | null) => void;
}

/** The line of a life, and the second one beside it. */
const TONES = ["line", "second"] as const satisfies readonly (keyof Inks)[];
const LINE_WIDTH = 2.5;
const HALO = 3;
const DASH = [1, 7];
const AHEAD = 0.35;

interface Way {
  step: number;
  who: number;
  from: GeoPoint;
  to: GeoPoint;
}

const waysOf = ({ steps }: JourneyPlan<unknown>): Way[] =>
  steps.flatMap(({ spot, ways }, step) =>
    ways.map(({ from, who }) => ({ from, step, to: spot, who }))
  );

/** The ways: drawn behind the traveller, dotted ahead and while at rest. */
const waysPaint = (
  plan: JourneyPlan<unknown>,
  playhead: Playhead,
  isActive: () => boolean
): DrawMap => {
  const ways = waysOf(plan);
  return (context, at, inks) => {
    const active = isActive();
    const { index, along } = momentAt(plan, playhead.now());
    context.lineCap = "round";
    const stroke = (
      arc: Arc,
      who: number,
      look: { alpha: number; dash: number[] }
    ) => {
      context.globalAlpha = look.alpha;
      context.setLineDash([]);
      context.strokeStyle = inks.paper;
      context.lineWidth = LINE_WIDTH + HALO;
      if (look.dash.length === 0) {
        traceArc(context, arc);
      }
      context.setLineDash(look.dash);
      context.strokeStyle = inks[TONES[who] ?? "line"];
      context.lineWidth = LINE_WIDTH;
      traceArc(context, arc);
    };
    for (const { from, step, to, who } of ways) {
      const arc = arcBetween(at(from), at(to));
      if (!active) {
        stroke(arc, who, { alpha: 1, dash: DASH });
      } else if (step < index) {
        stroke(arc, who, { alpha: 1, dash: [] });
      } else {
        stroke(arc, who, { alpha: AHEAD, dash: DASH });
        if (step === index && along > 0) {
          const share = prefersReducedMotion() ? 1 : eased(along);
          stroke(arcUntil(arc, share), who, { alpha: 1, dash: [] });
        }
      }
    }
  };
};

/** The face that travels; it stands at the last place it has reached. */
/** Two who are at one place stand beside each other. */
const SIDES = ["start", "end"] as const;

const TravellerPin = ({
  personId,
  who,
  plan,
  playhead,
  shown,
  aside,
}: {
  personId: string;
  who: number;
  plan: JourneyPlan<unknown>;
  playhead: Playhead;
  shown: boolean;
  /** Two who are at one place stand side by side. */
  aside: boolean;
}) => {
  const view = useStage();
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect((): (() => void) | undefined => {
    const element = ref.current;
    if (!element) {
      return undefined;
    }
    const start = plan.steps.find((step) => step.who.includes(who))?.spot;
    return view.place(
      element,
      () =>
        spotAt(plan, playhead.now(), who, prefersReducedMotion()) ??
        start ?? { lat: 0, lng: 0 }
    );
  }, [view, plan, playhead, who]);
  return (
    <div
      aria-hidden="true"
      className="urahn-map-traveller absolute top-0 left-0"
      data-aside={aside ? SIDES[who] : undefined}
      data-shown={shown ? "" : undefined}
      data-tone={TONES[who]}
      ref={ref}
    >
      <PersonAvatar personId={personId} size="md" />
    </div>
  );
};

const SECOND = 1000;

/** Turns the view to the way that comes, until a hand takes it. */
const useShots = (
  view: MapView,
  plan: JourneyPlan<unknown>,
  playhead: Playhead,
  still: boolean
): void => {
  useEffect(() => {
    let shown = -1;
    return playhead.subscribe(() => {
      view.refresh();
      if (still || !playhead.isPlaying()) {
        shown = -1;
        return;
      }
      const shot = shotAt(plan, playhead.now());
      if (shot && shot.key !== shown) {
        shown = shot.key;
        if (!view.isHeld()) {
          view.show(shot.points, { duration: TURN * SECOND });
        }
      }
    });
  }, [view, plan, playhead, still]);
};

/** A way this long is told in tens: it is as the crow flies. */
const FAR_KM = 100;
const TENS = 10;
const roundKm = (km: number): number =>
  km < FAR_KM ? Math.round(km) : Math.round(km / TENS) * TENS;

const PlayBar = ({
  playLabel,
  plan,
  playhead,
  journey,
  active,
}: {
  playLabel: string;
  plan: JourneyPlan<JourneyVisit>;
  playhead: Playhead;
  journey: Journey;
  active: boolean;
}) => {
  const { t } = useTranslation();
  const labels = useLabels();
  const playing = usePlayheadValue(playhead, (head) => head.isPlaying());
  const index = usePlayheadValue(
    playhead,
    (head) => momentAt(plan, head.now()).index
  );
  const step = plan.steps[index];
  const { stop } = journey.steps[index] ?? {};
  let button = playLabel;
  if (active) {
    button = playing ? t("map.journey.pause") : t("map.journey.goOn");
  }
  const Icon = playing ? PauseIcon : PlayIcon;
  return (
    <div className="urahn-map-bar" data-active={active ? "" : undefined}>
      <Button
        aria-label={button}
        className="shrink-0 max-md:min-h-11 max-md:min-w-11"
        data-variant="ghost"
        onClick={() => {
          if (playing) {
            playhead.pause();
          } else {
            playhead.play();
          }
        }}
      >
        <Icon aria-hidden="true" />
        {active ? null : <span>{playLabel}</span>}
      </Button>
      {active && step ? (
        <p aria-live="polite" className="m-0 min-w-0 flex-1 text-sm">
          <span className="block truncate font-medium">
            {[step.visit.when, step.visit.title].filter(Boolean).join(" · ")}
          </span>
          <span className="text-muted-foreground block truncate text-xs">
            {[labels.place(stop?.placeId, 1), step.visit.age]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </p>
      ) : (
        <span className="text-muted-foreground ms-auto min-w-0 truncate pe-2 text-xs tabular-nums">
          {t("map.journey.summary", {
            count: journey.stops.length,
            km: roundKm(lengthOf(plan)),
          })}
        </span>
      )}
    </div>
  );
};

/**
 * One life on a map, or two that meet: every place once, the ways between
 * them as arcs, and a button that lets the persons travel. Nothing moves
 * until it is pressed; a hand on the map takes the view over, and with
 * reduced motion the journey goes from place to place in steps.
 */
export const JourneyStage = ({
  travellers,
  visits,
  label,
  playLabel,
  className = "h-72",
  marked = null,
  onMark,
  onVisit,
}: JourneyStageProps) => {
  const snapshot = useSnapshot();
  const view = useMapView();
  const journey = useMemo(
    () => buildJourney(snapshot, visits),
    [snapshot, visits]
  );
  const plan = useMemo(() => {
    const who = new Map(visits.map((visit) => [visit.key, visit]));
    return planJourney<JourneyVisit>(
      journey.steps.map(({ stop, visit }) => ({
        spot: stop,
        visit: who.get(visit.key) ?? visit,
        who: who.get(visit.key)?.who,
      }))
    );
  }, [journey, visits]);
  const playhead = useMemo(
    () => createPlayhead({ from: 0, perSecond: 1, to: plan.duration }),
    [plan]
  );
  const active = usePlayheadValue(
    playhead,
    (head) => head.now() > 0 && head.now() < plan.duration
  );
  const isActive = useCallback(
    () => playhead.now() > 0 && playhead.now() < plan.duration,
    [playhead, plan]
  );
  const paint = useMemo(
    () => waysPaint(plan, playhead, isActive),
    [plan, playhead, isActive]
  );
  const hasWays = plan.steps.some((step) => step.ways.length > 0);
  const single = travellers.length === 1;
  // Two at once are seen together only from where both are in the picture.
  useShots(view, plan, playhead, !single);

  const labels = useLabels();
  const pins = useMemo(
    () =>
      journey.stops.map((stop): NamedPin => ({
        at: stop,
        isApproximate: stop.approximate,
        key: stop.placeId,
        name: labels.place(stop.placeId, 1),
        number: single && hasWays ? stop.number : undefined,
        title: labels.place(stop.placeId, 2),
      })),
    [journey, labels, single, hasWays]
  );

  const names = useMemo(() => pins.map(({ name }) => name), [pins]);

  useEffect(
    () => () => {
      playhead.pause();
    },
    [playhead]
  );

  const index = usePlayheadValue(
    playhead,
    (head) => momentAt(plan, head.now()).index
  );
  const current = active ? (plan.steps[index]?.visit.key ?? null) : null;
  useEffect(() => {
    onVisit?.(current);
  }, [onVisit, current]);

  // Begun or over: the whole journey in view, whoever held the map before.
  useEffect(() => {
    if (!active) {
      view.fit();
    }
  }, [view, active]);

  if (journey.stops.length === 0) {
    return null;
  }
  return (
    <div className="border-border bg-muted overflow-hidden rounded-2xl border">
      <MapStage
        className={className}
        label={label}
        names={names}
        points={journey.stops}
        view={view}
      >
        <MapInk paint={paint} />
        <NamedPins
          marked={marked}
          onPress={(key) => {
            onMark?.(key === marked ? null : key);
          }}
          pins={pins}
          toggles={onMark !== undefined}
        />
        {hasWays
          ? travellers.map(({ personId }, who) => (
              <TravellerPin
                aside={!single}
                key={personId}
                personId={personId}
                plan={plan}
                playhead={playhead}
                shown={active || !single}
                who={who}
              />
            ))
          : null}
      </MapStage>
      {hasWays ? (
        <PlayBar
          active={active}
          journey={journey}
          plan={plan}
          playLabel={playLabel}
          playhead={playhead}
        />
      ) : null}
    </div>
  );
};
