import { Button } from "@ui-sdk/react/button";
import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import {
  CalendarRangeIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CSSProperties, RefObject } from "react";

import { prefersReducedMotion } from "../../components/canvas/canvas";
import { useListVirtualizer } from "../../components/data-table/use-list-virtualizer";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "../../components/empty";
import { Page } from "../../components/page";
import { endPreview, personCard } from "../../components/person-card";
import { openPersonMenu } from "../../components/person-menu";
import { useLocale, useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import type { LensChrome } from "../family/chrome";
import { useFamilyClock } from "../family/clock";
import { useFamilyFilter } from "../family/filter";
import { useHits, usePale } from "../family/lit";
import { allYearsOf } from "../family/rows";
import { byStem, stemColour, stemsOf } from "../family/stems";
import type { Years } from "../family/years";
import { CarriedDot } from "../tree/carried-dot";
import { PLACED, useArriving, useCarried } from "../tree/carry";
import { LifeCard } from "../tree/life-card";
import { useTreeAhead, useTreeHref } from "../tree/root";
import {
  isNameBefore,
  keyOf,
  namesBefore,
  periodOf,
  rowsOf,
  stacked,
} from "./rows";
import type { Life, TimeRow } from "./rows";

/** The heights of the rows, and of the axis above them, in pixels. */
const LIFE = 30;
const HEAD = 44;
const AXIS = 32;
/** A dot of the crowd with the room around it, and the room around them all. */
const DOT = 5;
const AROUND_CROWD = 16;
/** The room for "120 more" beside the dots, and for a line of it below. */
const WORDS = 128;
const WORDS_LINE = 26;
/** So little a year may take before the years are wider than the screen. */
const MIN_SCALE = 0.7;
/** A life of a few days is still to be seen. */
const LEAST = 4;
/** So many generations up and down have a name of their own. */
const NAMED = 4;
/** Room at both ends, so that a line at the first year is not at the edge. */
const EDGE = 20;
/** About as wide as one letter of a name, and what stands around it. */
const LETTER = 7;
const AROUND_NAME = 24;
/** From here on there is room for the dates as well. */
const WIDE = 640;
/** Years named on the axis stand at least this far apart, in pixels. */
const LABEL_ROOM = 56;
/** The line of the year keeps this far from the edges, in pixels. */
const MARGIN = 48;
const STEPS = [10, 20, 50, 100, 200] as const;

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

interface Scale {
  from: number;
  /** Pixels one year takes. */
  scale: number;
  width: number;
}

const stemStyle = (stem: number): CSSProperties =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- React's style type knows no custom properties
  ({ "--stem": stemColour(stem) }) as CSSProperties;

/** One life: as long as it was, with the name beside it. */
const LifeBar = ({
  life: { personId, years },
  axis: { from, scale, width: whole },
  before,
  isRoot,
  href,
  stem,
}: {
  life: Life;
  axis: Scale;
  /** The side the names of this generation stand on. */
  before: boolean;
  isRoot: boolean;
  href: string;
  /** The colour of their surname. */
  stem: number;
}) => {
  const labels = useLabels();
  const pale = usePale(personId);
  const name = labels.person(personId);
  const dates = labels.lifespan(personId);
  const x = EDGE + (years.from - from) * scale;
  const width = Math.max(LEAST, (years.to - years.from) * scale);
  const shown = whole >= WIDE && dates ? dates : null;
  const isBefore = isNameBefore(
    { width, x },
    (name.length + (shown?.length ?? 0)) * LETTER + AROUND_NAME,
    whole,
    before
  );
  return (
    <HoverCardTrigger
      {...pale}
      aria-current={isRoot ? "true" : undefined}
      aria-label={[name, dates].filter(Boolean).join(", ")}
      className="urahn-life"
      controller={personCard}
      data-name-before={isBefore ? "" : undefined}
      data-person-id={personId}
      draggable={false}
      href={href}
      onClick={endPreview}
      onContextMenu={(event) => {
        openPersonMenu(personId, event);
      }}
      payload={personId}
      style={{
        ...stemStyle(stem),
        ...(isBefore
          ? { insetInlineEnd: whole - x - width }
          : { insetInlineStart: x }),
      }}
    >
      <span
        className="urahn-life-bar"
        data-open-end={years.ends ? undefined : ""}
        data-open-start={years.born ? undefined : ""}
        style={{ width }}
      />
      <span className="urahn-life-name">
        {name}
        {shown ? <span>{shown}</span> : null}
      </span>
    </HoverCardTrigger>
  );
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

/** Whether there is room for the words neither before nor after the dots. */
const isWideCrowd = (dots: readonly { x: number }[], width: number): boolean =>
  dots.some(({ x }) => x < WORDS) && dots.some(({ x }) => x > width - WORDS);

/** The others of a generation, each a dot over the year of their birth. */
const Crowd = ({
  axis: { from, scale, width },
  label,
  lives,
  onOpen,
  stemOf,
}: {
  axis: Scale;
  label: string;
  lives: readonly Life[];
  onOpen: () => void;
  stemOf: (personId: string) => number;
}) => {
  const { t } = useTranslation("graph");
  const hits = useHits();
  const { dots, height } = useMemo(
    () =>
      stacked(
        // One name on the other, the rest on top: layers, not confetti.
        byStem(lives, ({ personId }) => stemOf(personId)).flatMap(
          ({ items }) => items
        ),
        (year) => EDGE + (year - from) * scale,
        DOT
      ),
    [lives, stemOf, from, scale]
  );
  const arriving = useArriving();
  const count = t("time.more", { count: lives.length });
  const first = Math.min(...dots.map(({ x }) => x));
  const last = Math.max(...dots.map(({ x }) => x));
  const isBefore = first > width - last;
  // Dots over all the years leave no side for the words: they stand below.
  const isBelow = isWideCrowd(dots, width);
  const draw = (some: typeof dots) =>
    some.map(({ x, y }) => `M${x} ${height - y - DOT / 2}h0`).join("");
  const isLit = ({ personId }: { personId: string }) =>
    !hits || hits.has(personId);
  return (
    <button
      aria-label={`${label}: ${count}`}
      className="urahn-time-crowd"
      onClick={onOpen}
      type="button"
    >
      <svg aria-hidden="true" height={height} width={width}>
        <path d={draw(dots.filter((dot) => !isLit(dot)))} data-pale="" />
        {byStem(dots.filter(isLit), ({ personId }) => stemOf(personId)).map(
          ({ items, stem }) => (
            <path
              d={draw(items)}
              key={stem}
              style={{ stroke: stemColour(stem) }}
            />
          )
        )}
        {dots
          .filter(
            ({ personId }) => dots.length <= PLACED || arriving.has(personId)
          )
          .map(({ personId, x, y }) => (
            <CarriedDot
              key={personId}
              personId={personId}
              x={x}
              y={height - y - DOT / 2}
            />
          ))}
      </svg>
      <span
        style={
          isBefore && !isBelow
            ? { insetInlineEnd: width - first + DOT * 2 }
            : { insetInlineStart: isBelow ? EDGE : last + DOT * 2 }
        }
      >
        {count}
        <ChevronDownIcon aria-hidden="true" />
      </span>
    </button>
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
  useLayoutEffect(() => {
    const place = () => {
      const x = EDGE + (playhead.now() - from) * scale;
      if (ref.current) {
        ref.current.style.transform = `translateX(${x}px)`;
      }
      // Where the years are wider than the screen, the view goes along.
      const view = scrollRef.current;
      if (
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

const NONE: ReadonlySet<number | null> = new Set();

const Lives = ({ rootId }: { rootId: string | null }) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const hrefOf = useTreeHref();
  const { matching, rows: everybody } = useFamilyFilter();
  const stems = stemsOf(everybody);
  const { span, timed } = useFamilyClock();
  const scrollRef = useRef<HTMLDivElement>(null);
  const drawing = useRef<HTMLSpanElement>(null);
  const frame = useWidth(scrollRef);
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
  const scale = Math.max(MIN_SCALE, (frame - EDGE * 2) / count);
  const width = Math.max(frame, count * scale + EDGE * 2);
  const all = allYearsOf(snapshot);
  const lives = useMemo(() => {
    const years = allYearsOf(snapshot);
    return matching.flatMap(({ id }) => {
      const own = years.get(id);
      return own ? [{ personId: id, years: own }] : [];
    });
  }, [snapshot, matching]);
  const nameOf = useGroupName(rootId, lives.length);
  const rows = useMemo(
    () => rowsOf(snapshot, rootId, lives, open),
    [snapshot, rootId, lives, open]
  );
  const before = useMemo(
    () => namesBefore(rows, from + count / 2),
    [rows, from, count]
  );
  const heights = useMemo(
    () =>
      rows.map((row) => {
        if (row.kind === "crowd") {
          const { dots, height } = stacked(
            row.lives,
            (year) => EDGE + (year - from) * scale,
            DOT
          );
          const below = isWideCrowd(dots, width) ? WORDS_LINE : 0;
          return height + AROUND_CROWD + below;
        }
        return row.kind === "head" ? HEAD : LIFE;
      }),
    [rows, from, scale, width]
  );
  // Known with the rows, and not a render later as the virtualizer has it:
  // the view can go to a row of theirs at once.
  const total = heights.reduce((sum, height) => sum + height, 0);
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
    estimateSize: (index) => heights[index] ?? LIFE,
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
  useCarried(drawing, "[data-time-part]");
  // The person in the centre stands in the middle, whoever that becomes.
  const at = rows.findIndex(
    (row) => row.kind === "life" && row.personId === rootId
  );
  const centred = useRef<{ lives: unknown; rootId: string | null } | null>(
    null
  );
  useEffect(() => {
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
    const view = scrollRef.current;
    const above = heights.slice(0, at).reduce((sum, height) => sum + height, 0);
    view?.scrollTo({
      behavior: isWay && !prefersReducedMotion() ? "smooth" : "auto",
      top: above + (AXIS + LIFE - view.clientHeight) / 2,
    });
  }, [rootId, at, frame, heights, lives]);
  const missing = matching.length - lives.length;
  const axis = { from, scale, width };
  const own = rootId ? all.get(rootId) : undefined;
  const draw = (row: TimeRow) => {
    if (row.kind === "life") {
      return (
        <LifeBar
          axis={axis}
          before={before.has(row.generation)}
          href={hrefOf(row.personId)}
          isRoot={row.personId === rootId}
          life={row}
          stem={stems.of(row.personId)}
        />
      );
    }
    const label = nameOf(row.generation);
    const change = () => {
      toggle(row.generation);
    };
    return row.kind === "head" ? (
      <Head
        count={row.count}
        label={label}
        onClose={row.open ? change : undefined}
      />
    ) : (
      <Crowd
        axis={axis}
        label={label}
        lives={row.lives}
        onOpen={change}
        stemOf={stems.of}
      />
    );
  };
  return (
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
      <div className="urahn-lives" style={{ height: total, width }}>
        <span hidden ref={drawing} />
        {own ? <OwnTime axis={axis} years={own} /> : null}
        <ul>
          {/* Without a width everybody would have a wrong place, and glide
              from it to the right one. */}
          {(frame > 0 ? virtualizer.items : []).flatMap(({ index, start }) => {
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
                  transform: `translateY(${start}px)`,
                }}
              >
                {draw(row)}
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
