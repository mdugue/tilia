import { Button } from "@ui-sdk/react/button";
import { MapPinIcon, XIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
import { FilterSelect } from "../../components/data-table/toolbar";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../components/empty";
import { IconButton } from "../../components/icon-button";
import { MapInk, MapStage, useMapView } from "../../components/map/map-stage";
import type { MapView } from "../../components/map/view";
import { Page } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { createPlayhead, usePlayheadValue } from "../../lib/playhead";
import { useSnapshot } from "../../state/app";
import {
  formatRoute,
  MAP_PEOPLE,
  navigate,
  useRoute,
} from "../../state/router";
import type { MapPeople } from "../../state/router";
import type { TreeChrome } from "../tree";
import { useCarried } from "../tree/carry";
import { LifeCard } from "../tree/life-card";
import { TOUCH } from "../tree/life-card-parts";
import { treeSurfaceActions, useTreeAhead } from "../tree/root";
import { useViewMenu } from "../tree/view-menu";
import {
  generationTies,
  heartOf,
  lifeOf,
  livesByPlace,
  originsOf,
  peopleOf,
  sceneAt,
  spanOf,
  trailsOf,
} from "./lives";
import type { Gathering, Life, Span, YearScene } from "./lives";
import { PlaceMarks, WayPin } from "./marks";
import { overviewPaint, REVEAL_MS, yearPaint } from "./paint";
import { setMapPeople, setMapYear, useMapSettings } from "./settings";
import { TimeBar } from "./time-bar";

/** The whole time of a family takes about this long to play, in seconds. */
const PLAY_SECONDS = 40;
/** A short time is not stretched: at least so many years a second. */
const MIN_PACE = 4;
/** How long somebody is on the way, in seconds of playing. */
const WAY_SECONDS = 1.1;
/** Faces on the way at one moment; everybody else is a dot. */
const WAY_FACES = 12;
/** Persons a place names in the card; its page has them all. */
const LISTED = 40;

/** Faces and names reach this far from their place, in pixels. */
const PADDING = 96;

const NOBODY: YearScene = { gatherings: [], living: 0, ways: [] };

const DAY_MS = 86_400_000;
const YEAR_DAYS = 365.2425;
/** The unix epoch, in years. */
const EPOCH = 1970;
/** Today, in years: 2026.5 is the middle of 2026. */
const today = (): number => EPOCH + Date.now() / DAY_MS / YEAR_DAYS;

/** Which part of the family the map is asked for. */
const usePeople = (rootId: string) => {
  const snapshot = useSnapshot();
  const route = useRoute();
  const stored = useMapSettings((state) => state.people);
  const who = (route.view === "tree" ? route.people : undefined) ?? stored;
  const people = useMemo(
    () => peopleOf(snapshot, rootId, who),
    [snapshot, rootId, who]
  );
  return { people, who };
};

/** The lives of any persons, the first ones first where a place is full. */
const useLives = (people: readonly string[], rootId: string) => {
  const snapshot = useSnapshot();
  return useMemo(() => {
    const now = today();
    const lives = people.flatMap((id) => {
      const life = lifeOf(snapshot, id, now);
      return life ? [life] : [];
    });
    const visits = livesByPlace(lives);
    const root = lives.find((life) => life.personId === rootId);
    return {
      heart: heartOf(lives),
      lives,
      missing: people.length - lives.length,
      origins: originsOf(lives),
      root: root ?? null,
      span: spanOf(lives),
      spots: lives.flatMap(({ origin, stations }) => [origin, ...stations]),
      ties: generationTies(snapshot, lives),
      trails: trailsOf(lives),
      weight: (placeId: string) => visits.get(placeId) ?? 0,
    };
  }, [snapshot, people, rootId]);
};

type Lives = ReturnType<typeof useLives>;

/** Whether the map shows a year, and the clock that says which. */
const useYears = (span: Span | null) => {
  const route = useRoute();
  const asked = route.view === "tree" ? route.year : undefined;
  const [timed, setTimed] = useState(asked !== undefined);
  const from = span?.from ?? 0;
  const to = span?.to ?? 0;
  const pace = Math.max(MIN_PACE, (to - from) / PLAY_SECONDS);
  const [seen, setSeen] = useState(asked);
  const moment = useRef(asked);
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
  // Another person has other years; the moment stays.
  useLayoutEffect(() => {
    if (moment.current !== undefined) {
      playhead.seek(moment.current);
    }
    return () => {
      moment.current = playhead.now() > from ? playhead.now() : undefined;
      playhead.pause();
    };
  }, [playhead, from]);
  useLayoutEffect(() => {
    if (playhead.isPlaying()) {
      return;
    }
    if (asked === undefined) {
      playhead.seek(from);
    } else if (Math.floor(playhead.now()) !== asked) {
      playhead.seek(asked);
    }
  }, [asked, playhead, from]);
  return {
    allTimes: () => {
      playhead.pause();
      playhead.seek(from);
      setTimed(false);
      setMapYear(null);
    },
    choose: (year: number) => {
      setTimed(true);
      playhead.seek(year);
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
    seek: (year: number) => {
      setTimed(true);
      playhead.seek(year);
    },
    timed,
    wayYears: pace * WAY_SECONDS,
  };
};

type Years = ReturnType<typeof useYears>;

/** The persons of the moment; drawn anew twice a year, not every frame. */
const useScene = (lives: readonly Life[], years: Years): YearScene => {
  const { playhead, timed, wayYears } = years;
  const half = usePlayheadValue(
    playhead,
    (head) => Math.floor(head.now() * 2) / 2
  );
  return useMemo(
    () => (timed ? sceneAt(lives, half, wayYears) : NOBODY),
    [lives, half, timed, wayYears]
  );
};

const REST = ".urahn-map-chip, canvas";

/** The lines grow out of the places once, when the map of all times comes. */
const createReveal = () => {
  let began = 0;
  return {
    restart: () => {
      began = performance.now();
    },
    share: () =>
      prefersReducedMotion()
        ? 1
        : Math.min(1, (performance.now() - began) / REVEAL_MS),
  };
};

/** The lines, drawn anew with every frame of the clock. */
const Lines = ({
  data,
  years,
  view,
}: {
  data: Lives;
  years: Years;
  view: MapView;
}) => {
  const { playhead, timed, wayYears } = years;
  const { lives, root, ties, trails } = data;
  const reveal = useMemo(() => createReveal(), []);
  const paint = useMemo(() => {
    if (timed) {
      return yearPaint({ lives, playhead, trails, wayYears });
    }
    return overviewPaint({
      root,
      share: reveal.share,
      ties,
    });
  }, [timed, lives, playhead, root, ties, trails, wayYears, reveal]);
  useEffect(() => {
    if (timed) {
      return playhead.subscribe(view.refresh);
    }
    reveal.restart();
    let frame = 0;
    const step = () => {
      view.refresh();
      if (reveal.share() < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    step();
    return () => {
      cancelAnimationFrame(frame);
    };
    // Another paint is another map of all times, which grows anew.
    // oxlint-disable-next-line react/exhaustive-deps, react/exhaustive-effect-dependencies
  }, [view, playhead, timed, paint, reveal]);
  return <MapInk paint={paint} />;
};

/** Everything that stands on the map. */
const Persons = ({
  data,
  scene,
  years,
  rootId,
  view,
  onOpen,
}: {
  data: Lives;
  scene: YearScene;
  years: Years;
  rootId: string;
  view: MapView;
  onOpen: (placeIds: readonly string[]) => void;
}) => {
  const snapshot = useSnapshot();
  const route = useRoute();
  const drawing = useRef<HTMLSpanElement>(null);
  useCarried(drawing, REST);
  const { timed, playhead, wayYears } = years;
  const year = route.view === "tree" ? route.year : undefined;
  const hrefOf = (personId: string) =>
    formatRoute({ id: personId, mode: "map", view: "tree", year });
  const byId = useMemo(
    () => new Map(data.lives.map((life) => [life.personId, life])),
    [data.lives]
  );
  return (
    <>
      <span hidden ref={drawing} />
      <Lines data={data} view={view} years={years} />
      <PlaceMarks
        gatherings={timed ? scene.gatherings : data.origins}
        hrefOf={hrefOf}
        nameOf={(placeId) => snapshot.places.get(placeId)?.name ?? ""}
        onOpen={onOpen}
        rootId={rootId}
        weight={data.weight}
      />
      {scene.ways.slice(0, WAY_FACES).map(({ personId }) => {
        const life = byId.get(personId);
        return life ? (
          <WayPin
            href={hrefOf(personId)}
            isRoot={personId === rootId}
            key={personId}
            life={life}
            playhead={playhead}
            wayYears={wayYears}
          />
        ) : null;
      })}
    </>
  );
};

/** Who is at a place that was pressed, in the life card's place. */
const PlaceDetails = ({
  placeIds,
  gatherings,
  onClose,
}: {
  placeIds: readonly string[];
  gatherings: readonly Gathering[];
  onClose: () => void;
}) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const route = useRoute();
  const year = route.view === "tree" ? route.year : undefined;
  const people = gatherings
    .filter(({ placeId }) => placeIds.includes(placeId))
    .flatMap(({ personIds }) => personIds);
  const [placeId = ""] = placeIds;
  const more = people.length - LISTED;
  return (
    <div className="flex min-h-0 flex-col gap-2 px-1 pb-1">
      <div className="flex items-start gap-2">
        <h2 className="min-w-0 flex-1 text-base leading-snug font-semibold">
          {labels.place(placeId, 2)}
        </h2>
        <IconButton
          className="max-md:hidden"
          label={t("common:actions.close")}
          onClick={onClose}
        >
          <XIcon aria-hidden="true" />
        </IconButton>
      </div>
      <ul className="m-0 -mx-1 flex max-h-64 list-none flex-col overflow-y-auto p-0 max-md:max-h-none">
        {people.slice(0, LISTED).map((personId) => (
          <li key={personId}>
            <PersonChip
              className="w-full"
              href={formatRoute({
                id: personId,
                mode: "map",
                view: "tree",
                year,
              })}
              personId={personId}
            />
          </li>
        ))}
      </ul>
      {more > 0 ? (
        <p className="text-muted-foreground m-0 px-1 text-xs">
          {t("map.more", { count: more })}
        </p>
      ) : null}
      <div>
        <Button
          className={TOUCH}
          onClick={() => {
            navigate({ id: placeId, view: "places" });
          }}
        >
          <MapPinIcon aria-hidden="true" />
          <span>{t("map.openPlace")}</span>
        </Button>
      </div>
    </div>
  );
};

const PeopleOptions = ({ who }: { who: MapPeople }) => {
  const { t } = useTranslation("graph");
  return (
    <FilterSelect
      label={t("map.people.label")}
      onChange={setMapPeople}
      options={MAP_PEOPLE.map((value) => ({
        label: t(`map.people.${value}`),
        value,
      }))}
      value={who}
    />
  );
};

const NoPlaces = () => {
  const { t } = useTranslation("graph");
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia>
          <MapPinIcon />
        </EmptyMedia>
        <EmptyTitle>{t("map.empty")}</EmptyTitle>
        <EmptyDescription>{t("map.emptyHint")}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          onClick={() => {
            navigate({ view: "places" });
          }}
        >
          {t("map.toPlaces")}
        </Button>
      </EmptyContent>
    </Empty>
  );
};

const FamilyMap = ({
  data,
  rootId,
  span,
}: {
  data: Lives;
  rootId: string;
  span: Span | null;
}) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const view = useMapView(PADDING);
  const years = useYears(span);
  const { allTimes, choose, pause, play, seek, timed } = years;
  const snapshot = useSnapshot();
  // While the years run, the picture keeps its names: nobody is there yet.
  const names = useMemo(
    () =>
      timed
        ? []
        : data.origins.map(
            ({ placeId }) => snapshot.places.get(placeId)?.name ?? ""
          ),
    [data.origins, snapshot, timed]
  );
  const scene = useScene(data.lives, years);
  const shown = timed ? scene.gatherings : data.origins;
  /** The places that were pressed, for the person they were pressed at. */
  const [opened, setOpened] = useState<{
    placeIds: readonly string[];
    rootId: string;
  } | null>(null);
  const [sheet, setSheet] = useState<string | null>(null);
  const placeIds = opened?.rootId === rootId ? opened.placeIds : null;
  const close = () => {
    setOpened(null);
    setSheet(null);
  };
  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="relative min-h-0 flex-1">
        <MapStage
          className="size-full"
          description={t("canvas.keyboardHint")}
          home={data.root?.origin}
          homeLabel={data.root ? t("canvas.home") : undefined}
          label={t("map.label", { name: labels.person(rootId) })}
          menuActions={treeSurfaceActions}
          names={names}
          note={
            data.missing > 0 ? (
              <a href={formatRoute({ view: "places" })}>
                {t("map.missing", { count: data.missing })}
              </a>
            ) : null
          }
          points={data.spots}
          start={data.heart}
          view={view}
          whole
        >
          <Persons
            data={data}
            onOpen={(ids) => {
              setOpened(ids.length > 0 ? { placeIds: ids, rootId } : null);
            }}
            rootId={rootId}
            scene={scene}
            view={view}
            years={years}
          />
        </MapStage>
        <LifeCard
          mapless
          onClose={close}
          onOpen={() => {
            setSheet(rootId);
          }}
          open={placeIds !== null || sheet === rootId}
          personId={rootId}
        >
          {placeIds ? (
            <PlaceDetails
              gatherings={shown}
              onClose={close}
              placeIds={placeIds}
            />
          ) : null}
        </LifeCard>
      </div>
      {span ? (
        <TimeBar
          lives={data.lives}
          onAllTimes={allTimes}
          onPause={pause}
          onPlay={play}
          onYear={seek}
          onYearChosen={choose}
          playhead={years.playhead}
          span={span}
          summary={
            timed
              ? t("map.summaryYear", { count: scene.living })
              : t("map.summary", { count: data.lives.length })
          }
          timed={timed}
        />
      ) : null}
    </div>
  );
};

/**
 * The tree on a map: the same persons, at the places their events name.
 * Without a year everybody stands where their life began, and lines lead
 * from the parents' places to the children's; with one, the map shows who
 * was alive and where, and the years can be played.
 */
export const MapPage = ({
  chrome,
  rootId,
}: {
  chrome: TreeChrome;
  rootId: string;
}) => {
  useTreeAhead(rootId);
  const { people, who } = usePeople(rootId);
  const data = useLives(people, rootId);
  const viewMenu = useViewMenu(<PeopleOptions who={who} />, chrome.actions);
  return (
    <Page {...chrome} actions={viewMenu.actions} variant="flush">
      {data.lives.length > 0 ? (
        <FamilyMap data={data} rootId={rootId} span={data.span} />
      ) : (
        <NoPlaces />
      )}
      {viewMenu.floating}
    </Page>
  );
};
