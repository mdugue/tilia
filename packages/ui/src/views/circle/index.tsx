import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { useCallback, useId, useMemo, useRef } from "react";
import type { MouseEvent, RefObject } from "react";

import { createCanvasController } from "../../components/canvas/canvas";
import { Canvas, CanvasItem } from "../../components/canvas/canvas-parts";
import { Page } from "../../components/page";
import { NameMark, PersonAvatar } from "../../components/person-avatar";
import {
  endPreview,
  personCard,
  previewHeld,
} from "../../components/person-card";
import { openPersonMenu } from "../../components/person-menu";
import { DatesLine } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { contextOf, isWedding, sexOf, tieLabel } from "../../lib/roles";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import { THREAD_DASH } from "../graph/view/circle";
import type { LensChrome } from "../family/chrome";
import { usePale } from "../family/lit";
import { PictureTop } from "../family/picture-top";
import { useCarried } from "../tree/carry";
import { LEAVING, useStaged } from "../tree/glide";
import { LifeCard } from "../tree/life-card";
import {
  treeSurfaceActions,
  useTreeAhead,
  useTreeEditing,
  useTreeHref,
} from "../tree/root";
import { CirclePicker, circleSlots, SlotCard } from "./edit";
import { circleLayout, ORBITS } from "./layout";
import type { CircleLayout, CircleMember, Orbit } from "./layout";
import { CENTER_KEY, goneFrom, useCircleMotion } from "./use-circle-motion";
import type { CircleScene } from "./use-circle-motion";

const CARD_WIDTH = 200;
const CARD_HEIGHT = 52;
/** Half the box of the person in the middle. */
const CENTER_WIDTH = 88;
const CENTER_HEIGHT = 64;

const CARD =
  "absolute flex items-center gap-2 rounded-xl border ps-2 pe-3 text-start";
const PLAIN = "border-border bg-elevated hover:border-input";
/** A name from an entry, no person yet: dashed like an empty place. */
const NAME_ONLY = "border-border bg-background border-dashed";

/** What a member is to the person in the middle, in a word or two. */
export const useRoleLine = () => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  return useCallback(
    (member: CircleMember, middle: string): string => {
      const sex = sexOf(snapshot, member.personId);
      if (member.kin) {
        return t(`graph:circle.kin.${member.kin}`, { context: contextOf(sex) });
      }
      if (!member.role) {
        return "";
      }
      // On our side the word is for the person in the middle: "Patin von".
      const wordOf = (
        role: NonNullable<CircleMember["role"]>,
        side: CircleMember["side"],
        wedding: boolean
      ): string =>
        side === "ours"
          ? t("ties.of", {
              relation: tieLabel(t, role, {
                sex: sexOf(snapshot, middle),
                wedding,
              }),
            })
          : tieLabel(t, role, { sex, wedding });
      if (member.occasions.length === 0) {
        return wordOf(member.role, member.side, member.wedding);
      }
      // Each role once, in the order the entries name them: "Pate, Trauzeuge".
      const words = [
        ...new Set(
          member.occasions.map((occasion) =>
            wordOf(occasion, occasion.side, isWedding(occasion.event.type))
          )
        ),
      ];
      if (words.length === 1 && member.occasions.length > 1) {
        return t("graph:circle.often", {
          count: member.occasions.length,
          relation: words[0],
        });
      }
      return words.join(", ");
    },
    [t, snapshot]
  );
};

const placeOf = (member: CircleMember, extent: number) => ({
  height: CARD_HEIGHT,
  left: extent + member.x - CARD_WIDTH / 2,
  top: extent + member.y - CARD_HEIGHT / 2,
  width: CARD_WIDTH,
});

const MemberCard = ({
  member,
  middle,
  extent,
  href,
  leaving,
}: {
  member: CircleMember;
  /** Fades before the next circle, which does not have them. */
  leaving: boolean;
  /** The person in the middle. */
  middle: string;
  extent: number;
  href: string | null;
}) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const roleLine = useRoleLine();
  const pale = usePale(member.personId);
  const line = roleLine(member, middle);
  const style = placeOf(member, extent);
  if (member.slot) {
    return <SlotCard rootId={middle} slot={member.slot} style={style} />;
  }
  if (!(member.personId && href)) {
    const phrase = t("persons:circle.phrase", { name: member.phrase ?? "" });
    return (
      <div
        aria-label={`${phrase}, ${line}`}
        className={`${CARD} ${NAME_ONLY} ${leaving ? LEAVING : ""}`}
        data-circle-key={member.key}
        data-orbit={member.orbit}
        role="note"
        style={style}
      >
        <NameMark />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm leading-tight font-medium">
            {phrase}
          </span>
          <DatesLine text={line} />
        </span>
      </div>
    );
  }
  const { personId } = member;
  const name = labels.person(personId);
  return (
    <CanvasItem
      {...pale}
      aria-label={line ? `${name}, ${line}` : name}
      className={`${CARD} ${PLAIN} ${leaving ? LEAVING : ""}`}
      data-circle-key={member.key}
      data-orbit={member.orbit}
      data-person-id={personId}
      draggable={false}
      onClick={endPreview}
      onContextMenu={(event: MouseEvent) => {
        openPersonMenu(personId, event);
      }}
      render={
        <HoverCardTrigger
          controller={personCard}
          href={href}
          payload={personId}
        />
      }
      style={style}
      value={member.key}
    >
      <PersonAvatar personId={personId} size="md" />
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm leading-tight font-medium">
          {name}
        </span>
        <DatesLine
          sex={snapshot.persons.get(personId)?.sex}
          text={[line, labels.lifespan(personId)].filter(Boolean).join(" · ")}
        />
      </span>
    </CanvasItem>
  );
};

/**
 * How each orbit is drawn: the family solid like the tree's lines, the
 * circle dotted in the accent colour like its threads in the tree, the
 * names from entries dotted and grey.
 */
const ORBIT_LOOK: Record<Orbit, { className: string; dash?: string }> = {
  family: { className: "stroke-input" },
  known: { className: "stroke-accent/60", dash: THREAD_DASH },
  names: { className: "stroke-input", dash: THREAD_DASH },
};

/**
 * The name of each orbit, at its bottom, where the layout leaves room for
 * it: read from the middle down, the rings say family, circle, names.
 */
const OrbitLabels = ({ layout }: { layout: CircleLayout }) => {
  const { t } = useTranslation("graph");
  const { extent, radii } = layout;
  return ORBITS.flatMap((orbit) => {
    const reach = radii[orbit];
    return reach
      ? [
          <span
            className="bg-background text-muted-foreground pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2 text-xs font-medium whitespace-nowrap"
            data-circle-key={`orbit:${orbit}`}
            data-orbit={orbit}
            key={orbit}
            style={{ left: extent, top: extent + reach.ry }}
          >
            {t(`circle.orbit.${orbit}`)}
          </span>,
        ]
      : [];
  });
};

/** The words stand this far above the ring, in canvas units. */
const WORDS_RISE = 4;

/**
 * On an empty Umfeld, small words along the top of its ring say who could
 * stand there; they cut the dotted line where they stand.
 */
const EmptyWords = ({
  extent,
  rx,
  ry,
  words,
}: {
  extent: number;
  rx: number;
  ry: number;
  words: string;
}) => {
  const id = useId();
  // Over the top from left to right, so the words read upright.
  const arc = `M ${extent - rx} ${extent} A ${rx} ${ry} 0 0 1 ${extent + rx} ${extent}`;
  return (
    <g data-circle-part="words" data-orbit="known">
      <path d={arc} fill="none" id={id} stroke="none" />
      {/* The halo first, whole, so it cuts the ring but no letter. */}
      <text
        className="stroke-background fill-none text-sm italic"
        dy={WORDS_RISE}
        strokeLinejoin="round"
        strokeWidth={10}
        textAnchor="middle"
      >
        <textPath href={`#${id}`} startOffset="50%">
          {words}
        </textPath>
      </text>
      <text
        className="fill-muted-foreground stroke-none text-sm italic"
        dy={WORDS_RISE}
        textAnchor="middle"
      >
        <textPath href={`#${id}`} startOffset="50%">
          {words}
        </textPath>
      </text>
    </g>
  );
};

/** The orbits and the spokes to the close family, under the cards. */
const Orbits = ({
  layout,
  ref,
  emptyWords,
}: {
  layout: CircleLayout;
  ref: RefObject<SVGSVGElement | null>;
  /** What an empty Umfeld says along its ring; `null` when it is not empty. */
  emptyWords: string | null;
}) => {
  const { extent, radii, members } = layout;
  const size = extent * 2;
  const { known } = radii;
  return (
    <svg
      aria-hidden="true"
      ref={ref}
      className="stroke-input pointer-events-none absolute top-0 left-0 overflow-visible fill-none"
      height={size}
      width={size}
    >
      {ORBITS.flatMap((orbit) => {
        const reach = radii[orbit];
        return reach ? [{ orbit, ...reach }] : [];
      }).map(({ orbit, rx, ry }) => (
        <ellipse
          className={ORBIT_LOOK[orbit].className}
          cx={extent}
          cy={extent}
          data-circle-part="orbit"
          data-grow=""
          data-orbit={orbit}
          key={orbit}
          rx={rx}
          ry={ry}
          strokeDasharray={ORBIT_LOOK[orbit].dash}
          strokeLinecap="round"
          strokeWidth={1.5}
        />
      ))}
      {members
        .filter((member) => member.orbit === "family")
        .map((member) => (
          <line
            className="stroke-border"
            data-circle-part="spoke"
            key={member.key}
            strokeWidth={1.5}
            x1={extent}
            x2={extent + member.x}
            y1={extent}
            y2={extent + member.y}
          />
        ))}
      {emptyWords !== null && known ? (
        <EmptyWords
          extent={extent}
          rx={known.rx}
          ry={known.ry}
          words={emptyWords}
        />
      ) : null}
    </svg>
  );
};

/**
 * Who could stand in an empty Umfeld of this person, as its edit mode
 * offers places: godparents only where a baptism or birth is known,
 * witnesses only with a marriage. `null` while the Umfeld has people:
 * names alone fill it too, it is empty only with family alone.
 */
const useEmptyWords = (layout: CircleLayout, rootId: string): string | null => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const mobile = useIsMobile();
  const filled = layout.members.some(
    (member) => member.orbit === "known" || member.orbit === "names"
  );
  if (filled) {
    return null;
  }
  if (mobile) {
    return t("circle.emptyRing.short");
  }
  const slots = circleSlots(snapshot, rootId);
  const born = slots.some(
    (slot) => slot.kind === "godparent" && slot.eventId !== null
  );
  const united = slots.some((slot) => slot.kind === "witness");
  if (born && united) {
    return t("circle.emptyRing.all");
  }
  if (born) {
    return t("circle.emptyRing.godparents");
  }
  return united ? t("circle.emptyRing.witnesses") : t("circle.emptyRing.none");
};

/** Everything on the drawing that moves or appears on its own. */
const DRAWN = "[data-circle-key], [data-circle-part]";
/** What comes once the family has arrived: the rings outside and their people. */
const OUTSIDE = '[data-orbit="known"], [data-orbit="names"]';

/** Nobody leaves: the circle is shown as it is. */
const NOBODY: ReadonlySet<string> = new Set();

const CircleCanvas = ({
  scene,
  leaving,
}: {
  scene: CircleScene;
  /** Keys of the cards that fade before the next circle comes. */
  leaving: ReadonlySet<string>;
}) => {
  const { layout, rootId } = scene;
  const pale = usePale(rootId);
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const hrefOf = useTreeHref();
  const controller = useMemo(() => createCanvasController(), []);
  const orbitsRef = useRef<SVGSVGElement>(null);
  useCircleMotion(scene, controller, orbitsRef);
  useCarried(orbitsRef, DRAWN, OUTSIDE);
  const emptyWords = useEmptyWords(layout, rootId);
  const { extent, reach } = layout;
  const name = labels.person(rootId);
  const center = {
    bottom: extent + CENTER_HEIGHT,
    left: extent - CENTER_WIDTH,
    right: extent + CENTER_WIDTH,
    top: extent - CENTER_HEIGHT,
  };
  return (
    <Canvas
      bounds={{
        bottom: extent + reach.y,
        left: extent - reach.x,
        right: extent + reach.x,
        top: extent - reach.y,
      }}
      controller={controller}
      description={
        emptyWords === null
          ? t("canvas.keyboardHint")
          : `${emptyWords}. ${t("canvas.keyboardHint")}`
      }
      fitMaxZoom={1}
      home={center}
      homeLabel={t("canvas.home")}
      label={t("circle.label", { name })}
      maxZoom={2}
      menuActions={treeSurfaceActions}
      minZoom={0.1}
      onHold={previewHeld}
    >
      <Orbits emptyWords={emptyWords} layout={layout} ref={orbitsRef} />
      <OrbitLabels layout={layout} />
      <CanvasItem
        aria-current="true"
        aria-label={name}
        className={`border-accent bg-accent-soft absolute flex flex-col items-center justify-center gap-1 rounded-xl border ${leaving.has(CENTER_KEY(rootId)) ? LEAVING : ""}`}
        {...pale}
        data-circle-key={CENTER_KEY(rootId)}
        data-person-id={rootId}
        draggable={false}
        lead
        onClick={endPreview}
        render={
          <HoverCardTrigger
            controller={personCard}
            href={hrefOf(rootId)}
            payload={rootId}
          />
        }
        style={{
          height: CENTER_HEIGHT * 2,
          left: extent - CENTER_WIDTH,
          top: extent - CENTER_HEIGHT,
          width: CENTER_WIDTH * 2,
        }}
        value={`root:${rootId}`}
      >
        <PersonAvatar personId={rootId} size="lg" />
        <span className="flex max-w-40 flex-col items-center px-2">
          <span className="line-clamp-2 text-center text-sm leading-tight font-medium">
            {name}
          </span>
          <DatesLine
            sex={snapshot.persons.get(rootId)?.sex}
            text={labels.lifespan(rootId)}
          />
        </span>
      </CanvasItem>
      {layout.members.map((member) => (
        <MemberCard
          extent={extent}
          href={member.personId ? hrefOf(member.personId) : null}
          key={member.key}
          leaving={leaving.has(member.key)}
          member={member}
          middle={rootId}
        />
      ))}
    </Canvas>
  );
};

/**
 * The circle of one person ("Umfeld"): close family on the inner orbit,
 * everyone the entries and ties name on the next, names without a person
 * outside. A press on someone makes them the middle, so a godparent's own
 * circle is one step away.
 */
export const CirclePage = ({
  chrome,
  rootId,
}: {
  chrome: LensChrome;
  rootId: string;
}) => {
  const snapshot = useSnapshot();
  useTreeAhead(rootId);
  const editing = useTreeEditing();
  const layout = useMemo(
    () =>
      circleLayout(
        snapshot,
        rootId,
        editing ? circleSlots(snapshot, rootId) : []
      ),
    [snapshot, rootId, editing]
  );
  const latest = useMemo(() => ({ layout, rootId }), [layout, rootId]);
  const inPicture = useMemo(
    () =>
      new Set([
        rootId,
        ...layout.members.flatMap(({ personId }) => personId ?? []),
      ]),
    [layout, rootId]
  );
  const { shown, leaving } = useStaged<CircleScene, ReadonlySet<string>>(
    latest,
    NOBODY,
    goneFrom
  );
  return (
    <Page {...chrome} variant="flush">
      <div className="absolute inset-0 flex">
        <div className="relative min-w-0 flex-1">
          <CircleCanvas leaving={leaving} scene={shown} />
          <PictureTop shown={inPicture} />
          <LifeCard personId={rootId} />
          {editing ? <CirclePicker rootId={rootId} /> : null}
        </div>
      </div>
    </Page>
  );
};
