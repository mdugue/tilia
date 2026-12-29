import type { CanvasRect } from "@ui-sdk/core";
import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { ChevronDownIcon } from "lucide-react";
import { memo, useMemo } from "react";

import { isIn } from "../../components/canvas/ahead";
import { PersonAvatar } from "../../components/person-avatar";
import { usePersonLink } from "../../components/person-link";
import { useTranslation } from "../../i18n";
import { useHits, usePale } from "../family/lit";
import { byTint } from "../family/tints";
import type { Tint, TintOf } from "../family/tints";
import { OwnDots, dotPath, useOwnDots } from "../tree/carried-dot";
import type { Spot } from "../tree/carried-dot";
import { useTreeHref } from "../tree/root";
import { AROUND_CROWD, DOT, EDGE } from "./layout";
import type { CrowdLayout, Dot } from "./layout";

/** All dots of a crowd in a few strokes, drawn once for every zoom. */
const DotsView = ({
  dots,
  tintOf,
}: {
  dots: readonly Dot[];
  tintOf: TintOf;
}) => {
  const hits = useHits();
  const isPale = ({ personId }: Spot) => hits !== null && !hits.has(personId);
  const isOwn = useOwnDots(dots);
  const many = dots.filter((dot) => !isOwn(dot));
  return (
    <>
      <path d={dotPath(many.filter(isPale))} data-pale="" />
      {byTint(
        many.filter((dot) => !isPale(dot)),
        ({ personId }) => tintOf(personId)
      ).map(({ items, tint }) => (
        <path d={dotPath(items)} key={tint} style={{ stroke: tint }} />
      ))}
      <OwnDots dots={dots.filter(isOwn)} isPale={isPale} tintOf={tintOf} />
    </>
  );
};
const Dots = memo(DotsView);

/** A dot that has grown into a face. */
const CrowdFaceView = ({
  dot: { personId, x, y },
  href,
  tint,
}: {
  dot: Dot;
  href: string;
  /** Their colour, around the face. */
  tint: Tint;
}) => {
  const pale = usePale(personId);
  const { card, link, name } = usePersonLink(personId, href, false);
  return (
    <HoverCardTrigger
      {...link}
      {...card}
      {...pale}
      aria-label={name}
      className="urahn-crowd-face"
      style={{
        background: tint,
        transform: `translate(calc(${x}px * var(--zoom)), calc(${y}px * var(--zoom)))`,
      }}
    >
      <PersonAvatar personId={personId} />
    </HoverCardTrigger>
  );
};
const CrowdFace = memo(CrowdFaceView);

/** The others of a generation, each a dot over the year of their birth. */
export const Crowd = ({
  layout: { below, dots, first, height, last },
  label,
  onOpen,
  seen,
  tintOf,
  top,
  width,
  zoom,
}: {
  layout: CrowdLayout;
  label: string;
  onOpen: () => void;
  /** The part of the time in view, once there are faces to be seen. */
  seen: CanvasRect | null;
  tintOf: TintOf;
  /** Where the crowd begins in it. */
  top: number;
  width: number;
  zoom: number;
}) => {
  const { t } = useTranslation("graph");
  const hrefOf = useTreeHref();
  const count = t("time.more", { count: dots.length });
  const isBefore = first * zoom > width - EDGE * 2 - last * zoom;
  const side = isBefore
    ? { insetInlineEnd: width - EDGE - first * zoom + DOT * 2 }
    : { insetInlineStart: EDGE + last * zoom + DOT * 2 };
  const faces = useMemo(
    () =>
      seen
        ? dots.filter(({ x, y }) =>
            isIn(
              {
                x: EDGE + x * zoom,
                y: top + AROUND_CROWD / 2 + y * zoom,
              },
              seen
            )
          )
        : [],
    [dots, seen, top, zoom]
  );
  return (
    <>
      <button
        aria-label={`${label}: ${count}`}
        className="urahn-time-crowd"
        onClick={onOpen}
        type="button"
      >
        <svg aria-hidden="true" height={height * zoom} width={width}>
          <g transform={`translate(${EDGE} 0) scale(${zoom})`}>
            <Dots dots={dots} tintOf={tintOf} />
          </g>
        </svg>
        <span
          data-scene="last"
          style={below ? { insetInlineStart: EDGE } : side}
        >
          {count}
          <ChevronDownIcon aria-hidden="true" />
        </span>
      </button>
      {faces.length > 0 ? (
        <div className="urahn-crowd-faces">
          {faces.map((dot) => (
            <CrowdFace
              dot={dot}
              href={hrefOf(dot.personId)}
              key={dot.personId}
              tint={tintOf(dot.personId)}
            />
          ))}
        </div>
      ) : null}
    </>
  );
};
