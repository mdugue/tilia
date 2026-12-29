import type { CanvasRect } from "@ui-sdk/core";
import type { TreeSnapshot } from "@urahn/core";
import { useMemo } from "react";

import { rectAround } from "../../../components/canvas/placement";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useIsMobile } from "../../../lib/use-media-query";
import { useSnapshot } from "../../../state/app";
import { BOX_VIEW, closestZoom } from "../../family/person-size";
import { familyOf } from "../../person/circle";
import type { CircleSize } from "../../person/circle";
import { isPerson, rectOf } from "../../tree/picture/types";
import type { Part, TreeLine, TreePicture } from "../../tree/picture/types";
import { isBeside } from "../layout/route";
import { placedNodes, routedEdges } from "../layout/scene";
import type { GraphNode } from "../layout/scene";
import type { LayoutNode } from "../layout/types";
import { trailBetween } from "../model/trail";
import type { GraphModel } from "../model/types";
import { circleOverlay, CircleThreads, threadArcs } from "./circle";
import type { CircleThread } from "./circle";
import { Legend } from "./legend";
import { Minimap } from "./minimap";
import { PersonBranches } from "./person-branches";
import { PendingUnion, SlotNode } from "./slot-node";
import { useGraphLook } from "./state";
import { UnionNode } from "./union-node";
import type { LaidOutGraph } from "./use-graph-layout";

const NO_THREADS: CircleThread[] = [];

/** The words a tree of boxes needs beyond its model. */
interface Words {
  unnamed: string;
  /** Read out after the name of the person the tree is built around. */
  focus: string;
}

const placedAt = ({ height, id, width, x, y }: LayoutNode) => ({
  height,
  key: id,
  scale: 1,
  width,
  x: x + width / 2,
  y: y + height / 2,
});

const partOf = (
  node: GraphNode,
  model: GraphModel,
  circles: ReadonlyMap<string, CircleSize> | null,
  words: Words
): Part => {
  const placed = placedAt(node.box);
  if (node.kind === "person") {
    const { isFocus, lifespan, name: stored, personId, sex } = node.person;
    const name = stored || words.unnamed;
    return {
      ...placed,
      circle: circles?.get(personId),
      facts: lifespan,
      handles: (
        <PersonBranches
          hasFoot={node.box.hasFoot}
          name={name}
          person={node.person}
        />
      ),
      isRoot: isFocus,
      kind: "person",
      label: [name, lifespan, isFocus ? words.focus : ""]
        .filter(Boolean)
        .join(", "),
      name,
      personId,
      sex,
    };
  }
  if (node.kind === "slot") {
    const { slot } = node;
    return {
      ...placed,
      kind: "other",
      rides: slot.beside ? [slot.beside.id] : undefined,
      view: <SlotNode slot={slot} />,
    };
  }
  const { union } = node;
  if (union.pending) {
    return { ...placed, kind: "other", view: <PendingUnion /> };
  }
  const names = union.partnerIds.flatMap((id) => {
    const partner = model.persons.find((person) => person.id === id);
    return partner ? partner.name || words.unnamed : [];
  });
  return {
    ...placed,
    kind: "other",
    rides: union.partnerIds,
    view: <UnionNode partners={names.join(" & ")} union={union} />,
  };
};

/** Everybody, their unions and the empty places as parts of a picture. */
export const partsOf = (
  nodes: readonly GraphNode[],
  model: GraphModel,
  circles: ReadonlyMap<string, CircleSize> | null,
  words: Words
): Part[] => nodes.map((node) => partOf(node, model, circles, words));

export const linesOf = (
  model: GraphModel,
  graph: Pick<LaidOutGraph, "layout">
): TreeLine[] =>
  routedEdges(model, graph.layout).map(({ edge, points, relation }) => ({
    beside: edge.kind === "partner" && isBeside(points),
    from: edge.source,
    id: edge.id,
    pending: edge.kind === "slot",
    points,
    relation,
    to: edge.target,
  }));

/** The person and who stands beside, above and below them. */
const kinAround = (
  snapshot: TreeSnapshot,
  rootId: string,
  parts: readonly Part[]
): CanvasRect | undefined => {
  const kin = new Set([
    rootId,
    ...familyOf(snapshot, rootId)
      .filter(({ kin: role }) => role !== "sibling")
      .map(({ id }) => id),
  ]);
  return rectAround(
    parts
      .filter(isPerson)
      .filter(({ personId }) => kin.has(personId))
      .map((part) => rectOf(part))
  );
};

/** The tree of a person's relatives as a picture, once it is laid out. */
export const useRelatives = (
  graph: LaidOutGraph | null
): TreePicture | null => {
  const { t } = useTranslation("graph");
  const labels = useLabels();
  const snapshot = useSnapshot();
  const mobile = useIsMobile();
  const { includeCircle } = useGraphLook();
  return useMemo(() => {
    if (!graph) {
      return null;
    }
    const { layout, model } = graph;
    const nodes = placedNodes(model, layout);
    const overlay = includeCircle
      ? circleOverlay(
          snapshot,
          model.persons.map(({ personId }) => personId)
        )
      : null;
    const threads = overlay?.threads ?? NO_THREADS;
    const focus = model.persons.find(({ isFocus }) => isFocus);
    const parts = partsOf(nodes, model, overlay?.sizes ?? null, {
      focus: t("node.focusSuffix"),
      unnamed: t("common:unnamedPerson"),
    });
    const root = parts.find(({ key }) => key === focus?.id);
    const ties = {
      arcs: threadArcs(threads, nodes),
      nodes,
      rootId: focus?.personId,
      threads,
    };
    const editing = model.slots !== undefined;
    const isTied = threads.length > 0;
    return {
      chrome: (
        <>
          <div className="absolute start-3 top-3">
            <Legend model={model} threads={isTied} />
          </div>
          {/* While the tree is edited every place on it is worked on: no map over it. */}
          {mobile || editing ? null : <Minimap layout={layout} nodes={nodes} />}
        </>
      ),
      editing,
      kind: "graph",
      lines: linesOf(model, graph),
      over: isTied ? <CircleThreads part="words" {...ties} /> : null,
      parts,
      rootId: focus?.personId ?? null,
      trail: (key) =>
        focus ? trailBetween(model, key, focus.id) : new Set<string>(),
      under: isTied ? <CircleThreads part="line" {...ties} /> : null,
      view: {
        ...BOX_VIEW,
        bounds: { bottom: layout.height, left: 0, right: layout.width, top: 0 },
        description: t("canvas.keyboardHint"),
        home: root && rectOf(root),
        homeLabel: t("canvas.home"),
        near: focus && kinAround(snapshot, focus.personId, parts),
        label: t("canvas.label", {
          name: focus ? labels.person(focus.personId) : "",
        }),
        maxZoom: closestZoom(),
      },
    };
  }, [graph, includeCircle, labels, mobile, snapshot, t]);
};
