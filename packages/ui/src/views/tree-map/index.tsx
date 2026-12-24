import { Button } from "@ui-sdk/react/button";
import { MapPinIcon, XIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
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
import { usePlayheadValue } from "../../lib/playhead";
import { useSnapshot } from "../../state/app";
import {
  formatRoute,
  navigate,
  useRoute,
} from "../../state/router";
import type { LensChrome } from "../family/chrome";
import { useFamilyClock } from "../family/clock";
import { useFamilyFilter } from "../family/filter";
import { today } from "../family/years";
import { useCarried } from "../tree/carry";
import { LifeCard } from "../tree/life-card";
import { TOUCH } from "../tree/life-card-parts";
import { treeSurfaceActions, useTreeAhead } from "../tree/root";
import {
  generationTies,
  heartOf,
  lifeOf,
  livesByPlace,
  nearestFirst,
  originsOf,
  sceneAt,
  straightLine,
  trailsOf,
} from "./lives";
import type { Gathering, Life, YearScene } from "./lives";
import { PlaceMarks, WayPin } from "./marks";
import { overviewPaint, REVEAL_MS, yearPaint } from "./paint";

/** Faces on the way at one moment; everybody else is a dot. */
const WAY_FACES = 12;
/** Persons a place names in the card; its page has them all. */
const LISTED = 40;

/** Faces and names reach this far from their place, in pixels. */
const PADDING = 96;

const NOBODY: YearScene = { gatherings: [], living: 0, ways: [] };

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
      spots: lives.flatMap(({ origin, stations }) => [origin, ...stations]),
      ties: generationTies(snapshot, lives),
      trails: trailsOf(lives),
      weight: (placeId: string) => visits.get(placeId) ?? 0,
    };
  }, [snapshot, people, rootId]);
};

type Lives = ReturnType<typeof useLives>;
type Clock = ReturnType<typeof useFamilyClock>;

/** The persons of the moment; drawn anew twice a year, not every frame. */
const useScene = (lives: readonly Life[], years: Clock): YearScene => {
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
  years: Clock;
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
  years: Clock;
  rootId: string;
  view: MapView;
  onOpen: (placeIds: readonly string[]) => void;
}) => {
  const snapshot = useSnapshot();
  const route = useRoute();
  const drawing = useRef<HTMLSpanElement>(null);
  useCarried(drawing, REST);
  const { timed, playhead, wayYears } = years;
  const year = route.view === "family" ? route.year : undefined;
  const hrefOf = (personId: string) =>
    formatRoute({ id: personId, mode: "map", view: "family", year });
  const line = useMemo(
    () => straightLine(snapshot, rootId),
    [snapshot, rootId]
  );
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
        line={line}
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
  const year = route.view === "family" ? route.year : undefined;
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
                view: "family",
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
}: {
  data: Lives;
  rootId: string;
}) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const view = useMapView(PADDING);
  const years = useFamilyClock();
  const { timed } = years;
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
      <div className="absolute inset-0">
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
  );
};

/**
 * The family on a map: whoever the filter lets through, at the places their events name.
 * Without a year everybody stands where their life began, and lines lead
 * from the parents' places to the children's; with one, the map shows who
 * was alive and where, and the years can be played.
 */
export const MapPage = ({
  chrome,
  rootId,
}: {
  chrome: LensChrome;
  rootId: string;
}) => {
  useTreeAhead(rootId);
  const snapshot = useSnapshot();
  const { matching } = useFamilyFilter();
  const people = useMemo(
    () =>
      nearestFirst(
        snapshot,
        rootId,
        matching.map(({ id }) => id)
      ),
    [snapshot, rootId, matching]
  );
  const data = useLives(people, rootId);
  return (
    <Page {...chrome} variant="flush">
      {data.lives.length > 0 ? (
        <FamilyMap data={data} rootId={rootId} />
      ) : (
        <NoPlaces />
      )}
    </Page>
  );
};
