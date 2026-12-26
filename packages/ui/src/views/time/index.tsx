import type { CanvasRect } from "@ui-sdk/core";
import { Button } from "@ui-sdk/react/button";
import { CalendarRangeIcon, ChevronUpIcon } from "lucide-react";
import {
  useCallback,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CSSProperties, RefObject } from "react";

import { boxAhead } from "../../components/canvas/ahead";
import { prefersReducedMotion } from "../../components/canvas/canvas";
import {
  useZoomActions,
  ZoomControls,
} from "../../components/canvas/canvas-parts";
import { useListVirtualizer } from "../../components/data-table/use-list-virtualizer";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../components/empty";
import { Page } from "../../components/page";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import type { LensChrome } from "../family/chrome";
import { useFamilyClock } from "../family/clock";
import { useFamilyFilter } from "../family/filter";
import { allYearsOf } from "../family/rows";
import { byTint, useTints } from "../family/tints";
import type { Years } from "../family/years";
import { useCarried } from "../tree/carry";
import { LifeCard } from "../tree/life-card";
import { useTreeAhead, useTreeHref } from "../tree/root";
import { Crowd } from "./crowd";
import {
  ALL_LIVES,
  AXIS,
  crowdLayout,
  EDGE,
  FACED_CROWD,
  FACED_LIVES,
  HEAD,
  layoutAt,
} from "./layout";
import type { Scale } from "./layout";
import { LEAST, LifeBar } from "./life-bar";
import { keyOf, namesBefore, periodOf, rowsOf } from "./rows";
import type { TimeRow } from "./rows";
import { useDrawn, useTimeZoom } from "./zoom";

/** So little a year may take before the years are wider than the screen. */
const MIN_SCALE = 0.7;
/** So many generations up and down have a name of their own. */
const NAMED = 4;
/** Years named on the axis stand at least this far apart, in pixels. */
const LABEL_ROOM = 56;
/** The line of the year keeps this far from the edges, in pixels. */
const MARGIN = 48;
const STEPS = [1, 2, 5, 10, 20, 50, 100, 200] as const;

const useWidth = (ref: RefObject<HTMLElement | null>): number => {
  const [width, setWidth] = useState(0);
  useLayoutEffect((): (() => void) | undefined => {
    const element = ref.current;
    if (!element) {
      return undefined;
    }
    const read = () => {
      setWidth(element.clientWidth);
    };
    read();
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [ref]);
  return width;
};

/** What stands above a group: a generation, or the years of the births. */
const useGroupName = (rootId: string | null, count: number) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  return (generation: number | null): string => {
    if (rootId === null) {
      const from = generation ?? 0;
      return t("time.born", {
        from: String(from),
        to: String(from + periodOf(count) - 1),
      });
    }
    const name = labels.person(rootId);
    if (generation === null) {
      return t("time.apart", { name });
    }
    if (generation === 0) {
      return t("time.own", { name });
    }
    const far = Math.abs(generation);
    const side = generation > 0 ? "up" : "down";
    return far > NAMED
      ? t(`poster:rows.${side}More`, { count: far - 2, generation: far })
      : t(`poster:rows.${side}${far}`);
  };
};

/** Whose lives follow, and the way to put the many of them away again. */
const Head = ({
  count,
  label,
  onClose,
}: {
  count: number;
  label: string;
  /** Where everybody is shown who would otherwise be a dot. */
  onClose?: () => void;
}) => {
  const { t } = useTranslation("graph");
  const locale = useLocale();
  return (
    <div className="urahn-time-head">
      <h2>{label}</h2>
      <span className="text-muted-foreground tabular-nums">
        {count.toLocaleString(locale)}
      </span>
      {onClose ? (
        <Button data-variant="ghost" onClick={onClose}>
          <ChevronUpIcon aria-hidden="true" />
          {t("time.fewer")}
        </Button>
      ) : null}
    </div>
  );
};

/** The years above the lives, with a line down at each. */
const Axis = ({ from, scale, width }: Scale) => {
  const step = STEPS.find((one) => one * scale >= LABEL_ROOM) ?? 500;
  const first = Math.ceil(from / step) * step;
  const last = from + (width - EDGE * 2) / scale;
  const years: number[] = [];
  for (let year = first; year <= last; year += step) {
    years.push(year);
  }
  return (
    <div aria-hidden="true" className="urahn-time-axis" style={{ width }}>
      {years.map((year) => (
        <span
          key={year}
          style={{ insetInlineStart: EDGE + (year - from) * scale }}
        >
          {year}
        </span>
      ))}
    </div>
  );
};

/** The year that is looked at, moved with every frame of the clock. */
const YearLine = ({
  from,
  scale,
  scrollRef,
}: Scale & { scrollRef: RefObject<HTMLElement | null> }) => {
  const { playhead } = useFamilyClock();
  const ref = useRef<HTMLDivElement>(null);
  const shown = useRef<number | null>(null);
  useLayoutEffect(() => {
    const place = () => {
      const x = EDGE + (playhead.now() - from) * scale;
      if (ref.current) {
        ref.current.style.transform = `translateX(${x}px)`;
      }
      // Where the years are wider than the screen, the view goes along with
      // the year, but not when a zoom moves the line.
      const isOther = shown.current !== playhead.now();
      shown.current = playhead.now();
      const view = scrollRef.current;
      if (
        isOther &&
        view &&
        (x < view.scrollLeft + MARGIN ||
          x > view.scrollLeft + view.clientWidth - MARGIN)
      ) {
        view.scrollLeft = x - view.clientWidth / 2;
      }
    };
    place();
    return playhead.subscribe(place);
  }, [playhead, from, scale, scrollRef]);
  return <div aria-hidden="true" className="urahn-time-now" ref={ref} />;
};

/** How long the person in the centre lived, down through all the others. */
const OwnTime = ({ axis, years }: { axis: Scale; years: Years }) => (
  <div
    aria-hidden="true"
    className="urahn-time-own"
    style={{
      transform: `translateX(${EDGE + (years.from - axis.from) * axis.scale}px) scaleX(${Math.max(LEAST, (years.to - years.from) * axis.scale)})`,
    }}
  />
);

const livesStyle = (
  width: number,
  height: number,
  zoom: number
): CSSProperties =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React's style type knows no custom properties
  ({ "--zoom": zoom, height, width }) as CSSProperties;

const NONE: ReadonlySet<number | null> = new Set();

/** The part of the lives in view, with some around it, as the view moves. */
const useSeen = (scrollRef: RefObject<HTMLElement | null>) => {
  const [seen, setSeen] = useState<CanvasRect | null>(null);
  useLayoutEffect((): (() => void) | undefined => {
    const view = scrollRef.current;
    if (!view) {
      return undefined;
    }
    const read = () => {
      const { clientHeight, clientWidth, scrollLeft, scrollTop } = view;
      setSeen((before) =>
        boxAhead(
          {
            bottom: scrollTop + clientHeight - AXIS,
            left: scrollLeft,
            right: scrollLeft + clientWidth,
            top: scrollTop - AXIS,
          },
          before
        )
      );
    };
    read();
    view.addEventListener("scroll", read, { passive: true });
    return () => {
      view.removeEventListener("scroll", read);
    };
  }, [scrollRef]);
  return seen;
};

const Lives = ({ rootId }: { rootId: string | null }) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const hrefOf = useTreeHref();
  const { matching } = useFamilyFilter();
  const tintOf = useTints();
  const { dated: lives, span, timed } = useFamilyClock();
  const scrollRef = useRef<HTMLDivElement>(null);
  const livesRef = useRef<HTMLDivElement>(null);
  const drawing = useRef<HTMLSpanElement>(null);
  const frame = useWidth(scrollRef);
  const { controller, zoom } = useTimeZoom(scrollRef, livesRef);
  // Whose generations are open: with another person in the centre they are others.
  const [opened, setOpened] = useState<{
    generations: ReadonlySet<number | null>;
    rootId: string | null;
  }>({ generations: NONE, rootId });
  const open = opened.rootId === rootId ? opened.generations : NONE;
  const toggle = (generation: number | null) => {
    const next = new Set(open);
    if (!next.delete(generation)) {
      next.add(generation);
    }
    setOpened({ generations: next, rootId });
  };
  const from = span?.from ?? 0;
  const count = span ? span.to - span.from + 1 : 1;
  const afar = useMemo<Scale>(() => {
    const scale = Math.max(MIN_SCALE, (frame - EDGE * 2) / count);
    return { from, scale, width: Math.max(frame, count * scale + EDGE * 2) };
  }, [frame, from, count]);
  const axis = useMemo<Scale>(
    () => ({
      from,
      scale: afar.scale * zoom,
      width: (afar.width - EDGE * 2) * zoom + EDGE * 2,
    }),
    [from, afar, zoom]
  );
  const all = allYearsOf(snapshot);
  const nameOf = useGroupName(rootId, lives.length);
  const isAll = zoom >= ALL_LIVES;
  const rows = useMemo(
    () => rowsOf(snapshot, rootId, lives, isAll ? "all" : open),
    [snapshot, rootId, lives, isAll, open]
  );
  const before = useMemo(
    () => namesBefore(rows, from + count / 2),
    [rows, from, count]
  );
  const crowds = useMemo(
    () =>
      new Map(
        rows.flatMap((row) =>
          row.kind === "crowd"
            ? [
                [
                  keyOf(row),
                  crowdLayout(
                    // One colour on the other: layers, not confetti.
                    byTint(row.lives, ({ personId }) =>
                      tintOf(personId)
                    ).flatMap(({ items }) => items),
                    afar
                  ),
                ] as const,
              ]
            : []
        )
      ),
    [rows, tintOf, afar]
  );
  const layout = useMemo(
    () => layoutAt(rows, crowds, zoom),
    [rows, crowds, zoom]
  );
  const { heights, tops } = layout;
  const findText = useCallback(
    (row: TimeRow) => {
      if (row.kind === "head") {
        return "";
      }
      const shown = row.kind === "crowd" ? row.lives : [row];
      return shown.map(({ personId }) => labels.person(personId)).join(" · ");
    },
    [labels]
  );
  const virtualizer = useListVirtualizer({
    estimateSize: (index) => heights[index] ?? HEAD,
    findText,
    items: rows,
    offset: AXIS,
    overscan: 8,
    rowKey: (index) => {
      const row = rows[index];
      return row ? keyOf(row) : String(index);
    },
    scrollRef,
    sizes: heights,
  });
  useDrawn(controller, layout, axis);
  const around = useSeen(scrollRef);
  const seen = zoom >= FACED_CROWD ? around : null;
  useCarried(drawing, "[data-time-part]");
  // The person in the centre stands in the middle, whoever that becomes.
  const at = rows.findIndex(
    (row) => row.kind === "life" && row.personId === rootId
  );
  const own = rootId ? all.get(rootId) : undefined;
  const ownMiddle = own ? (own.from + own.to) / 2 : from;
  const centred = useRef<{ lives: unknown; rootId: string | null } | null>(
    null
  );
  const goToRoot = (behavior: ScrollBehavior) => {
    const view = scrollRef.current;
    const middle = EDGE + (ownMiddle - axis.from) * axis.scale;
    view?.scrollTo({
      behavior,
      left: middle - view.clientWidth / 2,
      top:
        (tops[at] ?? 0) + (AXIS + (heights[at] ?? 0) - view.clientHeight) / 2,
    });
  };
  const goHome = useEffectEvent(goToRoot);
  // Before anything is seen: who comes from another view goes to where they
  // stand once the person in the centre is in the middle (`useCarried`).
  useLayoutEffect(() => {
    const last = centred.current;
    if (at === -1) {
      if (last !== null && rootId === null) {
        // Back to everybody, who are read from the top.
        scrollRef.current?.scrollTo({ top: 0 });
      }
      // Filtered out: once back, they are gone to anew.
      centred.current = null;
      return;
    }
    if (frame === 0 || (last?.rootId === rootId && last.lives === lives)) {
      return;
    }
    // Searched for or no longer: other rows, and no way between them.
    const isWay = last !== null && last.lives === lives;
    centred.current = { lives, rootId };
    goHome(isWay && !prefersReducedMotion() ? "smooth" : "auto");
    if (!isWay) {
      // The event itself comes with the next frame, and the rows with it.
      scrollRef.current?.dispatchEvent(new Event("scroll"));
    }
  }, [rootId, at, frame, lives]);
  const zoomActions = useZoomActions(
    {
      ...controller,
      home: () => {
        goToRoot(prefersReducedMotion() ? "auto" : "smooth");
      },
    },
    at === -1 ? undefined : t("canvas.home")
  );
  const missing = matching.length - lives.length;
  const draw = (row: TimeRow, index: number) => {
    if (row.kind === "life") {
      return (
        <LifeBar
          axis={axis}
          before={before.has(row.generation)}
          faced={zoom >= FACED_LIVES}
          href={hrefOf(row.personId)}
          isRoot={row.personId === rootId}
          life={row}
          tint={tintOf(row.personId)}
        />
      );
    }
    const label = nameOf(row.generation);
    const change = () => {
      toggle(row.generation);
    };
    if (row.kind === "head") {
      return (
        <Head
          count={row.count}
          label={label}
          onClose={row.open ? change : undefined}
        />
      );
    }
    const crowd = crowds.get(keyOf(row));
    return crowd ? (
      <Crowd
        label={label}
        layout={crowd}
        onOpen={change}
        seen={seen}
        tintOf={tintOf}
        top={tops[index] ?? 0}
        width={axis.width}
        zoom={zoom}
      />
    ) : null;
  };
  return (
    <div className="urahn-time">
      <section
        aria-label={t("time.label")}
        className="urahn-scroll absolute inset-0 overflow-auto"
        data-ring="inset"
        ref={scrollRef}
        // A place to scroll with the keyboard.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
      >
        <Axis {...axis} />
        <div
          className="urahn-lives"
          ref={livesRef}
          style={livesStyle(axis.width, tops.at(-1) ?? 0, zoom)}
        >
          <span hidden ref={drawing} />
          {own ? <OwnTime axis={axis} years={own} /> : null}
          <ul>
            {/* Without a width everybody would have a wrong place, and glide
              from it to the right one. */}
            {(frame > 0 ? virtualizer.items : []).flatMap(({ index }) => {
              const row = rows[index];
              return row ? (
                <li
                  className={
                    open.has(row.generation) ? "urahn-appear" : undefined
                  }
                  data-time-part=""
                  key={keyOf(row)}
                  style={{
                    height: heights[index],
                    transform: `translateY(${tops[index] ?? 0}px)`,
                  }}
                >
                  {draw(row, index)}
                </li>
              ) : (
                []
              );
            })}
          </ul>
          {timed ? <YearLine {...axis} scrollRef={scrollRef} /> : null}
        </div>
        {missing > 0 ? (
          <p className="text-muted-foreground sticky start-0 m-0 w-max px-4 py-3 text-xs">
            {t("time.missing", { count: missing })}
          </p>
        ) : null}
      </section>
      <ZoomControls actions={zoomActions} />
    </div>
  );
};

/**
 * Everybody's life as a bar on the years, a generation under the other: who
 * lived at the same time, who never met. The light behind them is the life
 * of the person in the centre; the year below runs through all of them.
 */
export const TimePage = ({
  chrome,
  rootId,
}: {
  chrome: LensChrome;
  rootId: string | null;
}) => {
  const { t } = useTranslation("graph");
  const { lives } = useFamilyClock();
  useTreeAhead(rootId);
  return (
    <Page {...chrome} variant="flush">
      <div className="absolute inset-0">
        {lives.length > 0 ? (
          <Lives rootId={rootId} />
        ) : (
          <Empty>
            <EmptyHeader>
              <EmptyMedia>
                <CalendarRangeIcon />
              </EmptyMedia>
              <EmptyTitle>{t("time.empty")}</EmptyTitle>
              <EmptyDescription>{t("time.emptyHint")}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        <LifeCard personId={rootId} />
      </div>
    </Page>
  );
};
