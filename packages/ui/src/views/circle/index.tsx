import { useId, useMemo } from "react";

import { NameMark } from "../../components/person-avatar";
import { DatesLine } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import { closestZoom, OPENING, PERSON_BOX } from "../family/person-size";
import { THREAD_DASH } from "../graph/view/circle";
import { personKey, rectOf } from "../tree/picture/types";
import type { Part, TreePicture } from "../tree/picture/types";
import { usePicture } from "../tree/picture/use-picture";
import type { PictureSource } from "../tree/picture/use-picture";
import { useTreeEditing } from "../tree/root";
import { CirclePicker, circleSlots, SlotCard } from "./edit";
import { circleLayout, ORBITS } from "./layout";
import type { CircleLayout, CircleMember, Orbit } from "./layout";
import { useRoleLine } from "./role-line";

const MIN_ZOOM = 0.05;

/** A name from an entry that no person stands for yet. */
const NameOnly = ({ line, phrase }: { line: string; phrase: string }) => (
  <div
    aria-label={`${phrase}, ${line}`}
    className="urahn-card size-full"
    data-name-only=""
    role="note"
  >
    <NameMark />
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="urahn-card-name">{phrase}</span>
      <DatesLine text={line} />
    </span>
  </div>
);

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

/** The outer rings and who stands on them come once the family is there. */
const isLater = (orbit: Orbit): boolean => orbit !== "family";

/**
 * The name of each orbit, at its bottom, where the layout leaves room for
 * it: read from the middle down, the rings say family, circle, names.
 */
const OrbitLabels = ({ radii }: Pick<CircleLayout, "radii">) => {
  const { t } = useTranslation("graph");
  return ORBITS.flatMap((orbit) => {
    const reach = radii[orbit];
    return reach
      ? [
          <span
            className="bg-background text-muted-foreground pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2 text-xs font-medium whitespace-nowrap"
            data-enter=""
            data-later={isLater(orbit) ? "" : undefined}
            key={orbit}
            style={{ left: 0, top: reach.ry }}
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
  rx,
  ry,
  words,
}: {
  rx: number;
  ry: number;
  words: string;
}) => {
  const id = useId();
  // Over the top from left to right, so the words read upright.
  const arc = `M ${-rx} 0 A ${rx} ${ry} 0 0 1 ${rx} 0`;
  return (
    <g data-enter="" data-later="">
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

/** The orbits, under the cards. */
const Orbits = ({
  radii,
  emptyWords,
}: Pick<CircleLayout, "radii"> & {
  /** What an empty Umfeld says along its ring; `null` when it is not empty. */
  emptyWords: string | null;
}) => {
  const { known } = radii;
  return (
    <svg
      aria-hidden="true"
      className="urahn-lines pointer-events-none absolute top-0 left-0 size-px overflow-visible"
    >
      {ORBITS.flatMap((orbit) => {
        const reach = radii[orbit];
        return reach ? [{ orbit, ...reach }] : [];
      }).map(({ orbit, rx, ry }) => (
        <ellipse
          className={ORBIT_LOOK[orbit].className}
          data-enter=""
          data-grow=""
          data-later={isLater(orbit) ? "" : undefined}
          key={orbit}
          rx={rx}
          ry={ry}
          strokeDasharray={ORBIT_LOOK[orbit].dash}
          strokeLinecap="round"
        />
      ))}
      {emptyWords !== null && known ? (
        <EmptyWords rx={known.rx} ry={known.ry} words={emptyWords} />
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

/** Everybody on the rings, and the person in the middle. */
const usePartsOf = (layout: CircleLayout, rootId: string): Part[] => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const roleLine = useRoleLine();
  return useMemo(() => {
    const personPart = (
      personId: string,
      line: string,
      place: { later?: boolean; x: number; y: number }
    ): Part => {
      const name = labels.person(personId);
      return {
        ...PERSON_BOX,
        ...place,
        facts: [line, labels.lifespan(personId)].filter(Boolean).join(" · "),
        isRoot: personId === rootId,
        key: personKey(personId),
        kind: "person",
        label: line ? `${name}, ${line}` : name,
        name,
        personId,
        scale: 1,
        sex: snapshot.persons.get(personId)?.sex ?? "U",
      };
    };
    const memberPart = (member: CircleMember): Part => {
      const { orbit, personId, phrase, slot, x, y } = member;
      const place = { later: isLater(orbit), x, y };
      const line = roleLine(member, rootId);
      if (personId !== null) {
        return personPart(personId, line, place);
      }
      return {
        ...PERSON_BOX,
        ...place,
        key: member.key,
        kind: "other",
        scale: 1,
        view: slot ? (
          <SlotCard rootId={rootId} slot={slot} />
        ) : (
          <NameOnly
            line={line}
            phrase={t("circle.phrase", { name: phrase ?? "" })}
          />
        ),
      };
    };
    return [
      personPart(rootId, "", { x: 0, y: 0 }),
      ...layout.members.map(memberPart),
    ];
  }, [labels, layout, roleLine, rootId, snapshot, t]);
};

/** The circle as a picture: rings, and spokes to the close family. */
const useCirclePicture = (
  layout: CircleLayout,
  rootId: string,
  editing: boolean
): TreePicture => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const mobile = useIsMobile();
  const parts = usePartsOf(layout, rootId);
  const emptyWords = useEmptyWords(layout, rootId);
  return useMemo(() => {
    const { members, radii, reach } = layout;
    // On a phone the persons fill the width: the outer ring may lead out of
    // it where nobody stands on it at the side.
    const across = mobile ? layout.widest : reach.x;
    const middle = personKey(rootId);
    const hint = t("canvas.keyboardHint");
    const [root] = parts;
    const spokeOf = (key: string): string => `${middle}>${key}`;
    return {
      editing,
      kind: "circle",
      lines: members
        .filter(({ orbit }) => orbit === "family")
        .map(({ key, x, y }) => ({
          from: middle,
          id: spokeOf(personKey(key)),
          points: [
            { x: 0, y: 0 },
            { x, y },
          ],
          to: personKey(key),
        })),
      parts,
      rootId,
      trail: (key) => new Set([spokeOf(key)]),
      under: (
        <>
          <Orbits emptyWords={emptyWords} radii={radii} />
          <OrbitLabels radii={radii} />
        </>
      ),
      view: {
        bounds: {
          bottom: reach.y,
          left: -across,
          right: across,
          top: -reach.y,
        },
        description: emptyWords === null ? hint : `${emptyWords}. ${hint}`,
        fitMaxZoom: 1,
        home: root && rectOf(root),
        homeLabel: t("canvas.home"),
        label: t("circle.label", { name: labels.person(rootId) }),
        maxZoom: closestZoom(),
        minZoom: MIN_ZOOM,
        opening: OPENING,
      },
    };
  }, [editing, emptyWords, labels, layout, mobile, parts, rootId, t]);
};

/**
 * The circle of one person ("Umfeld"): close family on the inner orbit,
 * everyone the entries and ties name on the next, names without a person
 * outside. A press on someone makes them the middle, so a godparent's own
 * circle is one step away.
 */
export const CircleSource = ({ onPicture, rootId }: PictureSource) => {
  const snapshot = useSnapshot();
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
  usePicture(useCirclePicture(layout, rootId, editing), onPicture);
  return editing ? <CirclePicker rootId={rootId} /> : null;
};
