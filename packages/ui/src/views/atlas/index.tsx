import { Button } from "@ui-sdk/react/button";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import { MapIcon, MapPinOffIcon, PauseIcon, PlayIcon } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";

import type { AtlasArc, AtlasDot } from "../../components/map/atlas-canvas";
import { useMapReason, useMapScheme } from "../../components/map/map-frame";
import { EmptyState, Page } from "../../components/page";
import { PersonChip } from "../../components/person-chip";
import { useTranslation } from "../../i18n";
import { useSnapshot } from "../../state/app";
import {
  arcBetween,
  buildLives,
  gatheringsIn,
  movesBefore,
  nameInYear,
  yearSpan,
} from "./logic";

// oxlint-disable-next-line promise/prefer-await-to-then -- React.lazy takes a promise factory
const AtlasCanvas = lazy(
  async () => await import("../../components/map/atlas-canvas")
);

/** How long a move stays drawn, fading out. */
const MOVE_YEARS = 15;
const PLAY_STEP_MS = 140;
const LISTED_PLACES = 6;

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

export const AtlasView = () => {
  const { t } = useTranslation("atlas");
  const snapshot = useSnapshot();
  const thisYear = currentYear();
  const lives = useMemo(
    () => buildLives(snapshot, thisYear),
    [snapshot, thisYear]
  );
  const [first, last] = useMemo(() => yearSpan(lives), [lives]);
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
  const extent = useMemo(
    () =>
      lives.flatMap((life) =>
        life.stations.map((s): [number, number] => [s.lng, s.lat])
      ),
    [lives]
  );
  const dots = useMemo(
    () =>
      gatherings.map((gathering): AtlasDot => ({
        count: gathering.personIds.length,
        key: gathering.placeId,
        lat: gathering.lat,
        lng: gathering.lng,
      })),
    [gatherings]
  );
  const arcs = useMemo(
    () =>
      moves.map((move): AtlasArc => ({
        fade: move.age / MOVE_YEARS,
        key: `${move.personId}:${move.to.year}`,
        points: arcBetween(move.from, move.to),
      })),
    [moves]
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
                extent={extent}
                label={t("mapLabel", { year: shown })}
                onError={() => {
                  setFailed(true);
                }}
                scheme={scheme}
              />
            </Suspense>
          )}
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
                    key={`${move.personId}:${move.to.year}`}
                  >
                    <PersonChip personId={move.personId} />
                    <span className="text-muted-foreground">
                      {t("move", {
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
          <Slider
            className="flex-1"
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
          <span className="text-muted-foreground text-xs tabular-nums">
            {last}
          </span>
        </div>
      </div>
    </Page>
  );
};
