import { describe, expect, test } from "bun:test";

import type { ElkNode } from "elkjs/lib/elk-api";

import type { GraphModel } from "../../model/types";
import {
  ELK_ROOT_OPTIONS,
  fromElkGraph,
  fromElkPack,
  northPort,
  southPort,
  toElkGraph,
  toElkPack,
} from "../elk-graph";
import { SIZES } from "../types";

const person = (id: string, rank: number, isFocus = false) => ({
  childrenOpened: false,
  hasHiddenParents: false,
  hiddenChildren: 0,
  hiddenPartners: 0,
  hiddenParents: 0,
  id: `p:${id}`,
  isFocus,
  lifespan: "",
  name: id,
  parentsOpened: false,
  personId: id,
  rank,
  sex: "U" as const,
});

/** Father + mother (rank −1), their union, one adopted child (rank 0). */
const MODEL: GraphModel = {
  edges: [
    {
      id: "e:f:p:dad",
      kind: "partner",
      source: "p:dad",
      target: "u:f",
    },
    {
      id: "e:f:p:mum",
      kind: "partner",
      source: "p:mum",
      target: "u:f",
    },
    {
      appliesToPersonId: null,
      id: "e:f:c:kid",
      kind: "child",
      relation: "adopted",
      source: "u:f",
      target: "p:kid",
    },
  ],
  persons: [person("dad", -1), person("mum", -1), person("kid", 0, true)],
  unions: [
    {
      childIds: ["p:kid"],
      childrenOpened: false,
      familyId: "f",
      hiddenChildren: 0,
      id: "u:f",
      marriageYear: 1900,
      partnerIds: ["p:dad", "p:mum"],
      rank: -1,
      type: "marriage",
    },
  ],
};

/** The room between two partners, for their union. */
const SEAM = 52;
/** The parents' block: both, with the union between them. */
const COUPLE = SIZES.person.width * 2 + SEAM;

describe("toElkGraph", () => {
  const graph = toElkGraph(MODEL);

  test("uses the layered algorithm, top to bottom, with partitions", () => {
    expect(graph.layoutOptions).toBe(ELK_ROOT_OPTIONS);
    expect(graph.layoutOptions?.["elk.algorithm"]).toBe("layered");
    expect(graph.layoutOptions?.["elk.direction"]).toBe("DOWN");
    expect(graph.layoutOptions?.["elk.edgeRouting"]).toBe("ORTHOGONAL");
    expect(graph.layoutOptions?.["elk.partitioning.activate"]).toBe("true");
  });

  test("a couple is one node, as wide as both boxes with their union", () => {
    expect(graph.children?.map(({ id }) => id)).toEqual(["p:dad", "p:kid"]);
    expect(graph.children?.[0]).toMatchObject({
      height: SIZES.person.height,
      width: COUPLE,
    });
    expect(graph.children?.[1]).toMatchObject(SIZES.person);
  });

  test("the only line for ELK leads from the couple to their child", () => {
    expect(graph.edges).toEqual([
      { id: "e:f:c:kid", sources: ["u:f:s"], targets: ["p:kid:n"] },
    ]);
    const [couple] = graph.children ?? [];
    const foot = couple?.ports?.find(({ id }) => id === southPort("u:f"));
    expect(foot).toMatchObject({
      x: (COUPLE - 1) / 2,
      y: SIZES.person.height,
    });
  });

  test("the line of each partner's own parents ends over their box", () => {
    const [couple] = graph.children ?? [];
    const portOf = (partner: string) =>
      couple?.ports?.find(({ id }) => id === northPort(partner));
    const middle = (SIZES.person.width - 1) / 2;
    expect(portOf("p:dad")).toMatchObject({ x: middle });
    expect(portOf("p:mum")).toMatchObject({
      x: SIZES.person.width + SEAM + middle,
    });
  });
});

/** What ELK would send back for `MODEL` (hand-made). */
const LAID_OUT: ElkNode = {
  children: [
    { ...SIZES.person, id: "p:dad", width: COUPLE, x: 24, y: 24 },
    { ...SIZES.person, id: "p:kid", x: 144, y: 116 },
  ],
  edges: [
    {
      id: "e:f:c:kid",
      sections: [
        {
          endPoint: { x: 238, y: 116 },
          id: "s1",
          startPoint: { x: 238, y: 24 + SIZES.person.height },
        },
      ],
      sources: ["u:f:s"],
      targets: ["p:kid:n"],
    },
  ],
  height: 320,
  id: "root",
  width: 452,
};

describe("fromElkGraph", () => {
  const layout = fromElkGraph(LAID_OUT, MODEL);
  const nodes = new Map(layout.nodes.map((node) => [node.id, node]));

  test("takes the block apart: him, the union, her, on one line", () => {
    expect(layout).toMatchObject({ height: 320, width: 452 });
    expect(nodes.get("p:dad")).toMatchObject({ x: 24, y: 24 });
    expect(nodes.get("p:mum")).toMatchObject({
      x: 24 + SIZES.person.width + SEAM,
      y: 24,
    });
    const union = nodes.get("u:f");
    expect((union?.x ?? 0) + (union?.width ?? 0) / 2).toBe(24 + COUPLE / 2);
  });

  test("draws the partners' lines itself, and the child's out of the union", () => {
    const dad = layout.edges.find(({ id }) => id === "e:f:p:dad");
    const mum = layout.edges.find(({ id }) => id === "e:f:p:mum");
    const kid = layout.edges.find(({ id }) => id === "e:f:c:kid");
    const y = 24 + SIZES.person.height / 2;
    const joint = { x: 24 + COUPLE / 2, y };
    // From the middle of the box: from afar there is a dot.
    expect(dad?.points).toEqual([{ x: 24 + SIZES.person.width / 2, y }, joint]);
    expect(mum?.points.at(-1)).toEqual(joint);
    expect(kid?.points).toEqual([joint, { x: 238, y: 116 }]);
  });
});

describe("trees that are not joined", () => {
  test("are packed into one picture and moved to their places", () => {
    const models = [MODEL, MODEL];
    const pack = toElkPack(models, 1.5);
    expect(pack.children).toHaveLength(2);
    const layout = fromElkPack(
      {
        ...pack,
        children: pack.children?.map((part, index) => ({
          ...LAID_OUT,
          id: part.id,
          x: index * 500,
          y: 0,
        })),
        height: 320,
        width: 952,
      },
      models
    );
    expect(layout.width).toBe(952);
    const dads = layout.nodes.filter(({ id }) => id === "p:dad");
    expect(dads.map(({ x }) => x)).toEqual([24, 524]);
  });
});
