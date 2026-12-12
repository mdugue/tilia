import { Button } from "@ui-sdk/react/button";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import { META_KEYS } from "@urahn/core";
import { MapIcon, MapPinOffIcon, PauseIcon, PlayIcon } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";

import type {
  AtlasArc,
  AtlasDot,
  AtlasLabel,
} from "../../components/map/atlas-canvas";
import { useMapReason, useMapScheme } from "../../components/map/map-frame";
import { Page } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import { EmptyState } from "../empty-state";
import { ActivityStrip } from "./activity";
import {
  activityOf,
  arcBetween,
  buildLives,
  gatheringsIn,
  isJourney,
  movesBefore,
  nameInYear,
  peopleIn,
  regionsOf,
  sidesOf,
  worldBounds,
  yearSpan,
} from "./logic";
import { RegionSwitch, WORLD } from "./regions";

// oxlint-disable-next-line promise/prefer-await-to-then -- React.lazy takes a promise factory
const AtlasCanvas = lazy(
  async () => await import("../../components/map/atlas-canvas")
);

/** How long a move stays drawn, fading out. */
const MOVE_YEARS = 8;
const PLAY_STEP_MS = 140;
const LISTED_PLACES = 6;
/** Places that carry their name on the map. */
const NAMED_PLACES = 8;

/**
 * The family atlas (prototype): where the family lived in a year, and how
 * it moved. Drag through the years or press play.
 */
const currentYear = (): number => new Date().getFullYear();

/** Calls `step` on the play clock until the returned function stops it. */
const everyStep = (step: () => void): (() => void) => {
  const timer = setInterval(step, PLAY_STEP_MS);
  return () => {
    clearInterval(timer);
  };
};

/** A place takes the colour of a family that makes up a quarter of it. */
const FAMILY_SHARE = 0.25;

const leadingFamily = (
  personIds: readonly string[],
  familyOf: (personId: string) => number
): number => {
  const counts = new Map<number, number>();
  for (const personId of personIds) {
    const family = familyOf(personId);
    if (family >= 0) {
      counts.set(family, (counts.get(family) ?? 0) + 1);
    }
  }
  let best = -1;
  let most = 0;
  for (const [family, count] of counts) {
    if (count > most) {
      best = family;
      most = count;
    }
  }
  return most >= personIds.length * FAMILY_SHARE ? best : -1;
};

/** Names closer than this share of the frame would cover each other. */
const LABEL_ROOM = 0.06;

/**
 * Keeps a place's name off the map when a bigger place nearby already
 * carries one (the list is ordered biggest first).
 */
const apart = (frame: [[number, number], [number, number]] | null) => {
  const named: { lat: number; lng: number }[] = [];
  const width = frame ? Math.abs(frame[1][0] - frame[0][0]) : 10;
  const height = frame ? Math.abs(frame[1][1] - frame[0][1]) : 10;
  const roomX = Math.max(width, 1) * LABEL_ROOM;
  const roomY = Math.max(height, 1) * LABEL_ROOM;
  return (place: { lat: number; lng: number }): boolean => {
    const crowded = named.some(
      (other) =>
        Math.abs(other.lng - place.lng) < roomX * 3 &&
        Math.abs(other.lat - place.lat) < roomY
    );
    if (!crowded) {
      named.push(place);
    }
    return !crowded;
  };
};

/** The families with a colour of their own, and how many of them live now. */
const FamilyLegend = ({
  rootIds,
  counts,
}: {
  rootIds: readonly string[];
  counts: readonly number[];
}) => {
  const { t } = useTranslation("atlas");
  if (rootIds.length < 2) {
    return null;
  }
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-muted-foreground m-0 text-xs font-medium">
        {t("sides")}
      </h2>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
        {rootIds.map((rootId, index) => (
          <li
            className="flex items-center justify-between gap-2 text-sm"
            key={rootId}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: `var(--urahn-family-${index + 1})` }}
              />
              <PersonChip personId={rootId} />
            </span>
            <span className="text-muted-foreground tabular-nums">
              {counts[index] ?? 0}
            </span>
          </li>
        ))}
        <li className="text-muted-foreground flex items-center gap-2 text-xs">
          <span
            aria-hidden="true"
            className="size-2.5 shrink-0 rounded-full"
            style={{ background: "var(--urahn-family-other)" }}
          />
          {t("otherSide")}
        </li>
      </ul>
    </section>
  );
};

export const AtlasView = () => {
  const { t } = useTranslation("atlas");
  const snapshot = useSnapshot();
  const thisYear = currentYear();
  const lives = useMemo(
    () => buildLives(snapshot, thisYear),
    [snapshot, thisYear]
  );
  const [first, last] = useMemo(() => yearSpan(lives), [lives]);
  const regions = useMemo(() => regionsOf(snapshot, lives), [snapshot, lives]);
  const sides = useMemo(
    () =>
      sidesOf(snapshot, snapshot.meta.get(META_KEYS.homePersonId) ?? undefined),
    [snapshot]
  );
  const familyOf = useMemo(
    () => (personId: string) => sides.sideOf.get(personId) ?? -1,
    [sides]
  );
  const activity = useMemo(
    () => activityOf(lives, first, last),
    [lives, first, last]
  );
  const [regionKey, setRegionKey] = useState<string | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const scheme = useMapScheme();
  const reason = useMapReason(failed);
  const shown = year ?? Math.round((first + last) / 2);

  useEffect(() => {
    const step = () => {
      setYear((current) => {
        const next = (current ?? first) + 1;
        if (next >= last) {
          setPlaying(false);
          return last;
        }
        return next;
      });
    };
    return playing ? everyStep(step) : undefined;
  }, [playing, first, last]);

  const gatherings = useMemo(() => gatheringsIn(lives, shown), [lives, shown]);
  const moves = useMemo(
    () => movesBefore(lives, shown, MOVE_YEARS),
    [lives, shown]
  );
  const region =
    regionKey === WORLD
      ? null
      : (regions.find((candidate) => candidate.key === regionKey) ??
        regions[0] ??
        null);
  const focus = useMemo(
    () => (region ? region.bounds : worldBounds(regions)),
    [region, regions]
  );
  const dots = useMemo(
    () =>
      gatherings.map((gathering): AtlasDot => ({
        count: gathering.personIds.length,
        family: leadingFamily(gathering.personIds, familyOf),
        key: gathering.placeId,
        lat: gathering.lat,
        lng: gathering.lng,
      })),
    [gatherings, familyOf]
  );
  const arcs = useMemo(
    () =>
      moves.map((move): AtlasArc => ({
        fade: move.age / MOVE_YEARS,
        family: familyOf(move.personId),
        journey: isJourney(move),
        key: `${move.personId}:${move.to.year}:${move.from.placeId}:${move.to.placeId}`,
        points: arcBetween(move.from, move.to),
      })),
    [moves, familyOf]
  );
  const labels = useMemo(
    () =>
      gatherings
        .filter(
          (gathering) => !region || region.placeIds.has(gathering.placeId)
        )
        .filter(apart(focus))
        .slice(0, NAMED_PLACES)
        .map((gathering): AtlasLabel => ({
          count: gathering.personIds.length,
          key: gathering.placeId,
          lat: gathering.lat,
          lng: gathering.lng,
          text: nameInYear(snapshot, gathering.placeId, shown),
        })),
    [gatherings, region, focus, snapshot, shown]
  );

  if (lives.length === 0) {
    return (
      <Page title={t("title")}>
        <EmptyState
          description={t("emptyHint")}
          icon={<MapIcon />}
          title={t("empty")}
        />
      </Page>
    );
  }

  const living = gatherings.reduce(
    (sum, gathering) => sum + gathering.personIds.length,
    0
  );
  const recent = moves.filter((move) => move.age <= 3);
  const familyCounts = sides.rootIds.map(() => 0);
  for (const gathering of gatherings) {
    for (const personId of gathering.personIds) {
      const family = familyOf(personId);
      if (family >= 0) {
        familyCounts[family] = (familyCounts[family] ?? 0) + 1;
      }
    }
  }

  return (
    <Page
      subtitle={t("subtitle", { count: lives.length })}
      title={t("title")}
      variant="flush"
    >
      <div className="grid h-full min-h-0 grid-rows-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_18rem] md:grid-rows-[minmax(0,1fr)_auto]">
        <div className="bg-muted relative min-h-[50svh] md:min-h-0">
          {reason ? (
            <p className="text-muted-foreground absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-sm">
              <MapPinOffIcon aria-hidden="true" className="size-5" />
              {reason}
            </p>
          ) : (
            <Suspense fallback={null}>
              <AtlasCanvas
                arcs={arcs}
                dots={dots}
                focus={focus}
                label={t("mapLabel", { year: shown })}
                labels={labels}
                onError={() => {
                  setFailed(true);
                }}
                scheme={scheme}
              />
            </Suspense>
          )}
          {regions.length > 1 ? (
            <RegionSwitch
              chosen={region?.key ?? WORLD}
              counts={regions.map((candidate) =>
                peopleIn(candidate, gatherings)
              )}
              onChoose={setRegionKey}
              regions={regions}
            />
          ) : null}
        </div>
        <aside className="border-border urahn-scroll row-span-2 flex flex-col gap-4 overflow-y-auto border-t p-4 max-md:row-span-1 max-md:row-start-3 md:border-s md:border-t-0">
          <div>
            <p className="m-0 text-4xl font-semibold tracking-tight tabular-nums">
              {shown}
            </p>
            <p className="text-muted-foreground m-0 text-sm">
              {t("living", { count: living })}
            </p>
          </div>
          <FamilyLegend counts={familyCounts} rootIds={sides.rootIds} />
          <section className="flex flex-col gap-2">
            <h2 className="text-muted-foreground m-0 text-xs font-medium">
              {t("places")}
            </h2>
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
              {gatherings.slice(0, LISTED_PLACES).map((gathering) => (
                <li
                  className="flex items-baseline justify-between gap-2 text-sm"
                  key={gathering.placeId}
                >
                  <span className="truncate">
                    {nameInYear(snapshot, gathering.placeId, shown)}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {gathering.personIds.length}
                  </span>
                </li>
              ))}
            </ul>
          </section>
          <section className="flex flex-col gap-2">
            <h2 className="text-muted-foreground m-0 text-xs font-medium">
              {t("moves")}
            </h2>
            {recent.length === 0 ? (
              <p className="text-muted-foreground m-0 text-sm">
                {t("noMoves")}
              </p>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {recent.map((move) => (
                  <li
                    className="flex flex-col gap-0.5 text-sm"
                    key={`${move.personId}:${move.to.year}:${move.to.placeId}`}
                  >
                    <PersonChip personId={move.personId} />
                    <span className="text-muted-foreground">
                      {t(isJourney(move) ? "journey" : "move", {
                        from: nameInYear(
                          snapshot,
                          move.from.placeId,
                          move.to.year
                        ),
                        to: nameInYear(snapshot, move.to.placeId, move.to.year),
                        year: move.to.year,
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <p className="text-muted-foreground mt-auto mb-0 text-xs">
            {t("hint")}
          </p>
        </aside>
        <div className="border-border flex items-center gap-3 border-t px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <Button
            aria-label={playing ? t("pause") : t("play")}
            data-variant="solid"
            onClick={() => {
              if (!playing && shown >= last) {
                setYear(first);
              }
              setPlaying(!playing);
            }}
          >
            {playing ? (
              <PauseIcon aria-hidden="true" />
            ) : (
              <PlayIcon aria-hidden="true" />
            )}
          </Button>
          <span className="text-muted-foreground text-xs tabular-nums">
            {first}
          </span>
          <div className="relative flex flex-1 flex-col gap-1">
            <ActivityStrip
              activity={activity}
              first={first}
              label={t("activity")}
            />
            <Slider
              className="w-full"
              max={last}
              min={first}
              onValueChange={(value) => {
                setPlaying(false);
                const picked: number | readonly number[] = value;
                setYear(
                  typeof picked === "number" ? picked : (picked[0] ?? first)
                );
              }}
              value={shown}
            >
              <SliderControl>
                <SliderTrack>
                  <SliderIndicator />
                  <SliderThumb aria-label={t("year")} />
                </SliderTrack>
              </SliderControl>
            </Slider>
          </div>
          <span className="text-muted-foreground text-xs tabular-nums">
            {last}
          </span>
        </div>
      </div>
    </Page>
  );
};
