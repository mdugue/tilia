import type { CanvasRect } from "@ui-sdk/core";
import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { ChevronDownIcon } from "lucide-react";
import { memo, useMemo } from "react";

import { isIn } from "../../components/canvas/ahead";
import { PersonAvatar } from "../../components/person-avatar";
import { personCard } from "../../components/person-card";
import { usePersonLink } from "../../components/person-link";
import { useTranslation } from "../../i18n";
import { useHits, usePale } from "../family/lit";
import { byTint } from "../family/tints";
import type { Tint, TintOf } from "../family/tints";
import { CarriedDot } from "../tree/carried-dot";
import { PLACED, useArriving } from "../tree/carry";
import { useNamed } from "../tree/picture/pointed";
import { useTreeHref } from "../tree/root";
import { AROUND_CROWD, DOT, EDGE } from "./layout";
import type { CrowdLayout, Dot } from "./layout";

const pathOf = (dots: readonly Dot[]): string =>
  dots.map(({ x, y }) => `M${x} ${y}h0`).join("");

/** All dots of a crowd in a few strokes, drawn once for every zoom. */
const DotsView = ({
  dots,
  tintOf,
}: {
  dots: readonly Dot[];
  tintOf: TintOf;
}) => {
  const hits = useHits();
  const arriving = useArriving();
  const isLit = ({ personId }: Dot) => !hits || hits.has(personId);
  return (
    <>
      <path d={pathOf(dots.filter((dot) => !isLit(dot)))} data-pale="" />
      {byTint(dots.filter(isLit), ({ personId }) => tintOf(personId)).map(
        ({ items, tint }) => (
          <path d={pathOf(items)} key={tint} style={{ stroke: tint }} />
        )
      )}
      {dots
        .filter(
          ({ personId }) => dots.length <= PLACED || arriving.has(personId)
        )
        .map(({ personId, x, y }) => (
          <CarriedDot key={personId} personId={personId} x={x} y={y} />
        ))}
    </>
  );
};
const Dots = memo(DotsView);

/** The dot of the person whose name is pointed at beside the time. */
const NamedDot = ({ dots }: { dots: readonly Dot[] }) => {
  const named = useNamed();
  const dot = named && dots.find(({ personId }) => personId === named);
  return dot ? <path d={`M${dot.x} ${dot.y}h0`} data-named="" /> : null;
};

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
  const { link, name } = usePersonLink(personId, href, false);
  return (
    <HoverCardTrigger
      {...link}
      {...pale}
      aria-label={name}
      className="urahn-crowd-face"
      controller={personCard}
      href={href}
      payload={personId}
      style={{
        background: tint,
        transform: `translate(calc(${x}px * var(--zoom)), calc(${y}px * var(--zoom)))`,
      }}
    >
      <PersonAvatar className="urahn-near-face" personId={personId} />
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
            <NamedDot dots={dots} />
          </g>
        </svg>
        <span style={below ? { insetInlineStart: EDGE } : side}>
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
