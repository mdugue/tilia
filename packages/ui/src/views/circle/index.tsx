import { Button } from "@ui-sdk/react/button";
import { HoverCardTrigger } from "@ui-sdk/react/hover-card";
import { InfoIcon } from "lucide-react";
import { useMemo, useState } from "react";
import type { MouseEvent } from "react";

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
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { useIsMobile } from "../../lib/use-media-query";
import { useSnapshot } from "../../state/app";
import { tieLabel } from "../person/record/tie-rows";
import type { TreeChrome } from "../tree";
import { treeSurfaceActions, useTreeAhead, useTreeHref } from "../tree/root";
import { PersonPanel, TreeDetails } from "../tree/side-panel";
import { circleLayout } from "./layout";
import type { CircleLayout, CircleMember } from "./layout";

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

/** What a member is to the person in the middle, in a few words. */
const useRoleLine = () => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  return (member: CircleMember): string => {
    if (!member.role) {
      return member.personId ? labels.lifespan(member.personId) : "";
    }
    const relation = tieLabel(t, member.role);
    const named =
      member.side === "ours" ? t("ties.of", { relation }) : relation;
    return member.count > 1
      ? t("graph:circle.often", { count: member.count, relation: named })
      : named;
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
  extent,
  href,
}: {
  member: CircleMember;
  extent: number;
  href: string | null;
}) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const roleLine = useRoleLine();
  const line = roleLine(member);
  const style = placeOf(member, extent);
  const tone =
    member.orbit === "family" ? "text-muted-foreground" : "text-primary";
  if (!(member.personId && href)) {
    const phrase = t("persons:circle.phrase", { name: member.phrase ?? "" });
    return (
      <div
        aria-label={`${phrase}, ${line}`}
        className={`${CARD} ${NAME_ONLY}`}
        role="note"
        style={style}
      >
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">{phrase}</span>
          <span className={`truncate text-xs ${tone}`}>{line}</span>
        </span>
      </div>
    );
  }
  const { personId } = member;
  const name = labels.person(personId);
  return (
    <CanvasItem
      aria-label={line ? `${name}, ${line}` : name}
      className={`${CARD} ${PLAIN}`}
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
        <span className={`truncate text-xs ${tone}`}>{line}</span>
      </span>
    </CanvasItem>
  );
};

/** The orbits and the spokes to the close family, under the cards. */
const Orbits = ({ layout }: { layout: CircleLayout }) => {
  const { extent, radii, members } = layout;
  const size = extent * 2;
  return (
    <svg
      aria-hidden="true"
      className="stroke-input pointer-events-none absolute top-0 left-0 overflow-visible fill-none"
      height={size}
      width={size}
    >
      {Object.entries(radii).map(([orbit, { rx, ry }]) => (
        <ellipse
          cx={extent}
          cy={extent}
          key={orbit}
          rx={rx}
          ry={ry}
          strokeDasharray={orbit === "family" ? undefined : "4 6"}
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

const CircleCanvas = ({
  rootId,
  layout,
}: {
  rootId: string;
  layout: CircleLayout;
}) => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const hrefOf = useTreeHref();
  const controller = useMemo(() => createCanvasController(), []);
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
      <Orbits layout={layout} />
      <CanvasItem
        aria-current="true"
        aria-label={name}
        className="border-accent bg-accent-soft absolute flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border"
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
        <span className="line-clamp-2 max-w-40 px-2 text-center text-xs leading-tight font-medium">
          {name}
        </span>
      </CanvasItem>
      {layout.members.map((member) => (
        <MemberCard
          extent={extent}
          href={member.personId ? hrefOf(member.personId) : null}
          key={member.key}
          member={member}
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
  const alone = layout.members.every((member) => member.orbit === "family");
  return (
    <Page {...chrome} variant="flush">
      <div className="absolute inset-0 flex">
        <div className="relative min-w-0 flex-1">
          <CircleCanvas layout={layout} rootId={rootId} />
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
