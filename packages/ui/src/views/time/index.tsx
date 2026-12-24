import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { CalendarRangeIcon } from "lucide-react";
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
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useSnapshot } from "../../state/app";
import type { LensChrome } from "../family/chrome";
import { useFamilyClock } from "../family/clock";
import { useFamilyFilter } from "../family/filter";
import { usePale } from "../family/lit";
import { allYearsOf } from "../family/rows";
import { stemColour, stemsOf } from "../family/stems";
import { useCarried } from "../tree/carry";
import { LifeCard } from "../tree/life-card";
import { useTreeAhead, useTreeHref } from "../tree/root";
import { lanesOf, stepsFrom } from "./lanes";
import type { Bar } from "./lanes";

/** One row of lives, and the axis above them, in pixels. */
const LANE = 32;
const AXIS = 32;
/** A life of seventy years needs room for a name. */
const MIN_SCALE = 2.4;
const GAP = 6;
/** Room at both ends, so that a line at the first year is not at the edge. */
const EDGE = 16;
/** At the end there is more of it: the names of the youngest are longer than their lives. */
const END = 128;
/** About as wide as one letter of a name, and what stands around it. */
const LETTER = 7;
const AROUND_NAME = 20;
const LONGEST_NAME = 200;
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

const LifeBar = ({
  bar,
  top,
  isRoot,
  href,
  stem,
}: {
  bar: Bar;
  top: number;
  isRoot: boolean;
  href: string;
  /** The colour of their surname. */
  stem: number;
}) => {
  const labels = useLabels();
  const { personId, width, x, years } = bar;
  const pale = usePale(personId);
  const name = labels.person(personId);
  const dates = labels.lifespan(personId);
  return (
    <li
      className="urahn-life"
      style={{ insetInlineStart: x, transform: `translateY(${top}px)`, width }}
    >
      <HoverCardTrigger
        {...pale}
        aria-current={isRoot ? "true" : undefined}
        aria-label={[name, dates].filter(Boolean).join(", ")}
        controller={personCard}
        data-open-end={years.ends ? undefined : ""}
        data-open-start={years.born ? undefined : ""}
        data-person-id={personId}
        draggable={false}
        href={href}
        onClick={endPreview}
        onContextMenu={(event) => {
          openPersonMenu(personId, event);
        }}
        payload={personId}
        style={stemStyle(stem)}
      >
        <span className="truncate">{name}</span>
      </HoverCardTrigger>
    </li>
  );
};

/** The years above the lives, with a line down at each. */
const Axis = ({ from, scale, width }: Scale) => {
  const step = STEPS.find((one) => one * scale >= LABEL_ROOM) ?? 500;
  const first = Math.ceil(from / step) * step;
  const last = from + (width - EDGE - END) / scale;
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

const Lives = ({ rootId }: { rootId: string }) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const hrefOf = useTreeHref();
  const { matching, rows } = useFamilyFilter();
  const stems = stemsOf(rows);
  const { span, timed } = useFamilyClock();
  const scrollRef = useRef<HTMLDivElement>(null);
  const drawing = useRef<HTMLSpanElement>(null);
  const frame = useWidth(scrollRef);
  const steps = useMemo(() => stepsFrom(snapshot, rootId), [snapshot, rootId]);
  const from = span?.from ?? 0;
  const years = span ? span.to - span.from + 1 : 1;
  const scale = Math.max(MIN_SCALE, (frame - EDGE - END) / years);
  const width = Math.max(frame, years * scale + EDGE + END);
  const lives = useMemo(() => {
    const all = allYearsOf(snapshot);
    return matching.flatMap(({ id }) => {
      const own = all.get(id);
      return own ? [{ personId: id, years: own }] : [];
    });
  }, [snapshot, matching]);
  const lanes = useMemo(
    () =>
      lanesOf(lives, steps, {
        from,
        gap: GAP,
        roomFor: (personId) =>
          Math.min(
            LONGEST_NAME,
            labels.person(personId).length * LETTER + AROUND_NAME
          ),
        scale,
      }),
    [lives, steps, from, labels, scale]
  );
  const findText = useCallback(
    (lane: Bar[]) =>
      lane.map(({ personId }) => labels.person(personId)).join(" · "),
    [labels]
  );
  const virtualizer = useListVirtualizer({
    estimateSize: () => LANE,
    findText,
    items: lanes,
    offset: AXIS,
    overscan: 6,
    scrollRef,
  });
  useCarried(drawing, "[data-time-part]");
  // The person in the centre stands in the first row: the view goes there,
  // and along the years to the middle of their life.
  const root = lanes[0]?.find(({ personId }) => personId === rootId);
  const middle = root ? EDGE + root.x + root.width / 2 : null;
  const centred = useRef<string | null>(null);
  useEffect(() => {
    if (middle === null || frame === 0 || centred.current === rootId) {
      return;
    }
    const isFirst = centred.current === null;
    centred.current = rootId;
    scrollRef.current?.scrollTo({
      behavior: isFirst || prefersReducedMotion() ? "auto" : "smooth",
      // At a year the view stays there; the bar is found in its row.
      ...(timed ? {} : { left: middle - frame / 2 }),
      top: 0,
    });
  }, [rootId, middle, frame, timed]);
  const missing = matching.length - lives.length;
  const axis = { from, scale, width };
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
      <div
        className="urahn-lives"
        style={{
          backgroundPositionX:
            EDGE + (Math.ceil(from / 10) * 10 - from) * scale,
          backgroundSize: `${scale * 10}px 100%`,
          height: virtualizer.size,
          width,
        }}
      >
        <span hidden ref={drawing} />
        <ul>
          {virtualizer.items.flatMap(({ index, start }) =>
            (lanes[index] ?? []).map((bar) => (
              <LifeBar
                bar={bar}
                href={hrefOf(bar.personId)}
                isRoot={bar.personId === rootId}
                key={bar.personId}
                stem={stems.of(bar.personId)}
                top={start}
              />
            ))
          )}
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
 * Everybody's life as a bar on the years: who lived at the same time, who
 * never met. The nearest to the person in the centre stand on top; the
 * year below runs through all of them.
 */
export const TimePage = ({
  chrome,
  rootId,
}: {
  chrome: LensChrome;
  rootId: string;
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
