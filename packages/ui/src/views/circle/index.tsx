import { Button } from "@ui-sdk/react/button";
import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { InfoIcon } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import type { MouseEvent, RefObject } from "react";

import { createCanvasController } from "../../components/canvas/canvas";
import { Canvas, CanvasItem } from "../../components/canvas/canvas-parts";
import { Page } from "../../components/page";
import { PersonAvatar } from "../../components/person-avatar";
import {
  endPreview,
  personCard,
  previewHeld,
} from "../../components/person-card";
import { openPersonMenu } from "../../components/person-menu";
import { DatesLine } from "../../components/person-text";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import { THREAD_DASH } from "../graph/view/circle";
import { isWedding } from "../person/circle";
import { sexOf } from "../person/record/circle";
import { contextOf, tieLabel } from "../person/record/tie-rows";
import type { TreeChrome } from "../tree";
import { LEAVING, useStaged } from "../tree/glide";
import { treeSurfaceActions, useTreeAhead, useTreeHref } from "../tree/root";
import { PersonPanel, TreeDetails } from "../tree/side-panel";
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
const PLAIN = "border-border bg-elevated hover:border-input cursor-pointer";
/** A name from an entry, no person yet: dashed like an empty place. */
const NAME_ONLY = "border-border bg-background border-dashed";

/** What a member is to the person in the middle, in a word or two. */
const useRoleLine = () => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  return (member: CircleMember, middle: string): string => {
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
          wordOf(occasion, occasion.side, isWedding(occasion.event))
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
  };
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
  const line = roleLine(member, middle);
  const style = placeOf(member, extent);
  if (!(member.personId && href)) {
    const phrase = t("persons:circle.phrase", { name: member.phrase ?? "" });
    return (
      <div
        aria-label={`${phrase}, ${line}`}
        className={`${CARD} ${NAME_ONLY} ${leaving ? LEAVING : ""}`}
        data-circle-key={member.key}
        role="note"
        style={style}
      >
        <span
          aria-hidden="true"
          className="border-input size-8 shrink-0 rounded-full border border-dashed"
        />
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
      aria-label={line ? `${name}, ${line}` : name}
      className={`${CARD} ${PLAIN} ${leaving ? LEAVING : ""}`}
      data-circle-key={member.key}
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
            key={orbit}
            style={{ left: extent, top: extent + reach.ry }}
          >
            {t(`circle.orbit.${orbit}`)}
          </span>,
        ]
      : [];
  });
};

/** The orbits and the spokes to the close family, under the cards. */
const Orbits = ({
  layout,
  ref,
}: {
  layout: CircleLayout;
  ref: RefObject<SVGSVGElement | null>;
}) => {
  const { extent, radii, members } = layout;
  const size = extent * 2;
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
            key={member.key}
            strokeWidth={1.5}
            x1={extent}
            x2={extent + member.x}
            y1={extent}
            y2={extent + member.y}
          />
        ))}
    </svg>
  );
};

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
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const hrefOf = useTreeHref();
  const controller = useMemo(() => createCanvasController(), []);
  const orbitsRef = useRef<SVGSVGElement>(null);
  useCircleMotion(scene, controller, orbitsRef);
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
      description={t("canvas.keyboardHint")}
      fitMaxZoom={1}
      home={center}
      homeLabel={t("canvas.home")}
      label={t("circle.label", { name })}
      maxZoom={2}
      menuActions={treeSurfaceActions}
      minZoom={0.1}
      onHold={previewHeld}
    >
      <Orbits layout={layout} ref={orbitsRef} />
      <OrbitLabels layout={layout} />
      <CanvasItem
        aria-current="true"
        aria-label={name}
        className={`border-accent bg-accent-soft absolute flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border ${leaving.has(CENTER_KEY(rootId)) ? LEAVING : ""}`}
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
  chrome: TreeChrome;
  rootId: string;
}) => {
  const { t } = useTranslation("graph");
  const snapshot = useSnapshot();
  const mobile = useIsMobile();
  const [detailsOf, setDetailsOf] = useState<string | null>(null);
  if (detailsOf !== null && detailsOf !== rootId) {
    setDetailsOf(null);
  }
  useTreeAhead(rootId);
  const layout = useMemo(
    () => circleLayout(snapshot, rootId),
    [snapshot, rootId]
  );
  const latest = useMemo(() => ({ layout, rootId }), [layout, rootId]);
  const { shown, leaving } = useStaged<CircleScene, ReadonlySet<string>>(
    latest,
    NOBODY,
    goneFrom
  );
  const alone = layout.members.every((member) => member.orbit === "family");
  return (
    <Page {...chrome} variant="flush">
      <div className="absolute inset-0 flex">
        <div className="relative min-w-0 flex-1">
          <CircleCanvas leaving={leaving} scene={shown} />
          {mobile ? (
            // The phone's header has no room for it next to the person.
            <div
              className="absolute end-3 top-3 z-10 flex gap-2"
              data-slot="tree-actions"
            >
              <Button
                aria-label={t("panel.title")}
                onClick={() => {
                  setDetailsOf(rootId);
                }}
              >
                <InfoIcon aria-hidden="true" />
              </Button>
            </div>
          ) : null}
          {alone ? (
            <p className="border-border bg-elevated text-muted-foreground absolute bottom-3 left-1/2 z-10 max-w-sm -translate-x-1/2 rounded-xl border px-3 py-2 text-center text-xs shadow-sm">
              {t("circle.empty")}
            </p>
          ) : null}
        </div>
        <TreeDetails
          onClose={() => {
            setDetailsOf(null);
          }}
          open={detailsOf === rootId}
        >
          <PersonPanel personId={rootId} />
        </TreeDetails>
      </div>
    </Page>
  );
};
