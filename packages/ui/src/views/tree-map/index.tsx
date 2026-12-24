import { Button } from "@ui-sdk/react/button";
import { momentOfJdn, todayAsJdn } from "@urahn/core";
import type { TreeSnapshot } from "@urahn/core";
import { MapPinIcon, XIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
import { FilterSelect } from "../../components/data-table/toolbar";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "../../components/empty";
import { EmptyPicture } from "../../components/empty-picture";
import { IconButton } from "../../components/icon-button";
import { MapInk, MapStage, useMapView } from "../../components/map/map-stage";
import { flightMs } from "../../components/map/view";
import type { MapView } from "../../components/map/view";
import { Page } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useTranslation } from "../../i18n";
import { glide } from "../../lib/glide";
import { useLabels } from "../../lib/labels";
import { usePlayheadValue } from "../../lib/playhead";
import { useSnapshot } from "../../state/app";
import {
  formatRoute,
  lastingLook,
  MAP_PEOPLE,
  navigate,
  useRoute,
} from "../../state/router";
import type { MapPeople } from "../../state/router";
import type { TreeChrome } from "../tree";
import { useCarried } from "../tree/carry";
import { LifeCard } from "../tree/life-card";
import { TOUCH } from "../tree/life-card-parts";
import { treeSurfaceActions, useTreeAhead, useTreeHref } from "../tree/root";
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
  spotsOf,
  trailsOf,
} from "./lives";
import type { Life, YearScene } from "./lives";
import { PlaceMarks, WayPin } from "./marks";
import { overviewPaint, yearPaint } from "./paint";
import { setMapPeople, useMapSettings } from "./settings";
import { TimeBar } from "./time-bar";
import { halfYearOf, useYears } from "./years";
import type { Years } from "./years";

/** Faces on the way at one moment; everybody else is a dot. */
const WAY_FACES = 12;
/** Persons a place names in the card; its page has them all. */
const LISTED = 40;

/** Faces and names reach this far from their place, in pixels. */
const PADDING = 96;

const NOBODY: YearScene = { gatherings: [], ways: [] };

/** Which part of the family the map is asked for. */
const usePeople = (rootId: string) => {
  const snapshot = useSnapshot();
  const asked = lastingLook(useRoute()).people;
  const stored = useMapSettings((state) => state.people);
  const who = asked ?? stored;
  const people = useMemo(
    () => peopleOf(snapshot, rootId, who),
    [snapshot, rootId, who]
  );
  return { people, who };
};

/** Another person in the middle of the tree changes nobody's life. */
const known = new WeakMap<TreeSnapshot, Map<string, Life | null>>();

const knownLifeOf = (snapshot: TreeSnapshot, personId: string): Life | null => {
  const lives = known.get(snapshot) ?? new Map<string, Life | null>();
  known.set(snapshot, lives);
  let life = lives.get(personId);
  if (life === undefined) {
    life = lifeOf(snapshot, personId, momentOfJdn(todayAsJdn()));
    lives.set(personId, life);
  }
  return life;
};

/** The lives of any persons, the first ones first where a place is full. */
const useLives = (people: readonly string[], rootId: string) => {
  const snapshot = useSnapshot();
  return useMemo(() => {
    const lives = people.flatMap((id) => {
      const life = knownLifeOf(snapshot, id);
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
      spots: spotsOf(lives),
      ties: generationTies(snapshot, lives),
      trails: trailsOf(lives),
      weight: (placeId: string) => visits.get(placeId) ?? 0,
    };
  }, [snapshot, people, rootId]);
};

type Lives = ReturnType<typeof useLives>;

/** The persons of the moment; drawn anew twice a year, not every frame. */
const useScene = (lives: readonly Life[], years: Years): YearScene => {
  const { playhead, timed, wayYears } = years;
  const half = usePlayheadValue(playhead, halfYearOf);
  return useMemo(
    () => (timed ? sceneAt(lives, half, wayYears) : NOBODY),
    [lives, half, timed, wayYears]
  );
};

const REST = ".urahn-map-chip, canvas";

/** How much of the lines has grown, 0 to 1. */
const createShare = () => {
  let share = 0;
  return {
    now: () => share,
    set: (next: number) => {
      share = next;
    },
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
  const grown = useMemo(() => createShare(), []);
  const paint = useMemo(
    () =>
      timed
        ? yearPaint({ lives, playhead, trails, wayYears })
        : overviewPaint({ root, share: grown.now, ties }),
    [timed, lives, playhead, root, ties, trails, wayYears, grown]
  );
  useEffect((): (() => void) | undefined => {
    if (timed) {
      return playhead.subscribe(view.tick);
    }
    const grow = (share: number) => {
      grown.set(share);
      view.tick();
    };
    if (prefersReducedMotion()) {
      grow(1);
      return undefined;
    }
    return glide(
      (_progress, time) => {
        grow(time);
      },
      () => {
        grow(1);
      },
      flightMs()
    );
    // Another paint is another map of all times, which grows anew.
    // oxlint-disable-next-line react/exhaustive-deps, react/exhaustive-effect-dependencies
  }, [view, playhead, timed, paint, grown]);
  return <MapInk paint={paint} />;
};

/** Everything that stands on the map. */
const Persons = ({
  data,
  years,
  rootId,
  view,
  onOpen,
}: {
  data: Lives;
  years: Years;
  rootId: string;
  view: MapView;
  onOpen: (placeIds: readonly string[]) => void;
}) => {
  const snapshot = useSnapshot();
  const hrefOf = useTreeHref();
  const scene = useScene(data.lives, years);
  const drawing = useRef<HTMLSpanElement>(null);
  useCarried(drawing, REST);
  const { timed, playhead, wayYears } = years;
  const nameOf = useCallback(
    (placeId: string) => snapshot.places.get(placeId)?.name ?? "",
    [snapshot]
  );
  return (
    <>
      <span hidden ref={drawing} />
      <Lines data={data} view={view} years={years} />
      <PlaceMarks
        gatherings={timed ? scene.gatherings : data.origins}
        hrefOf={hrefOf}
        nameOf={nameOf}
        onOpen={onOpen}
        rootId={rootId}
        weight={data.weight}
      />
      {scene.ways.slice(0, WAY_FACES).map((life) => (
        <WayPin
          href={hrefOf(life.personId)}
          isRoot={life.personId === rootId}
          key={life.personId}
          life={life}
          playhead={playhead}
          wayYears={wayYears}
        />
      ))}
    </>
  );
};

/** Who is at a place that was pressed, in the life card's place. */
const PlaceDetails = ({
  placeIds,
  data,
  years,
  onClose,
}: {
  placeIds: readonly string[];
  data: Lives;
  years: Years;
  onClose: () => void;
}) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const hrefOf = useTreeHref();
  const scene = useScene(data.lives, years);
  const people = (years.timed ? scene.gatherings : data.origins)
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
              href={hrefOf(personId)}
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
        <EmptyPicture motif="places" />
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

const FamilyMap = ({ data, rootId }: { data: Lives; rootId: string }) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const view = useMapView(PADDING);
  const { span } = data;
  const years = useYears(span);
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
  /** The places that were pressed, for the person they were pressed at. */
  const [opened, setOpened] = useState<{
    placeIds: readonly string[];
    rootId: string;
  } | null>(null);
  const [sheet, setSheet] = useState<string | null>(null);
  const placeIds = opened?.rootId === rootId ? opened.placeIds : null;
  const open = useCallback(
    (ids: readonly string[]) => {
      setOpened(ids.length > 0 ? { placeIds: ids, rootId } : null);
    },
    [rootId]
  );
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
            onOpen={open}
            rootId={rootId}
            view={view}
            years={years}
          />
        </MapStage>
        <LifeCard
          onClose={close}
          onOpen={() => {
            setSheet(rootId);
          }}
          open={placeIds !== null || sheet === rootId}
          personId={rootId}
        >
          {placeIds ? (
            <PlaceDetails
              data={data}
              onClose={close}
              placeIds={placeIds}
              years={years}
            />
          ) : null}
        </LifeCard>
      </div>
      {span ? <TimeBar lives={data.lives} span={span} years={years} /> : null}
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
        <FamilyMap data={data} rootId={rootId} />
      ) : (
        <NoPlaces />
      )}
      {viewMenu.floating}
    </Page>
  );
};
