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
import { SEAM } from "../stack";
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

/** The parents' block: both, with the union as the seam between them. */
const COUPLE = SIZES.person.height * 2 + SEAM;

describe("toElkGraph", () => {
  const graph = toElkGraph(MODEL);

  test("uses the layered algorithm, top to bottom, with partitions", () => {
    expect(graph.layoutOptions).toBe(ELK_ROOT_OPTIONS);
    expect(graph.layoutOptions?.["elk.algorithm"]).toBe("layered");
    expect(graph.layoutOptions?.["elk.direction"]).toBe("DOWN");
    expect(graph.layoutOptions?.["elk.edgeRouting"]).toBe("ORTHOGONAL");
    expect(graph.layoutOptions?.["elk.partitioning.activate"]).toBe("true");
  });

  test("a couple is one node, as high as both boxes with their seam", () => {
    expect(graph.children?.map(({ id }) => id)).toEqual(["p:dad", "p:kid"]);
    expect(graph.children?.[0]).toMatchObject({
      height: COUPLE,
      width: SIZES.person.width,
    });
    expect(graph.children?.[1]).toMatchObject(SIZES.person);
  });

  test("the only line for ELK leads from the couple to their child", () => {
    expect(graph.edges).toEqual([
      { id: "e:f:c:kid", sources: ["u:f:s"], targets: ["p:kid:n"] },
    ]);
    const [couple] = graph.children ?? [];
    const foot = couple?.ports?.find(({ id }) => id === southPort("u:f"));
    expect(foot?.y).toBe(COUPLE);
  });

  test("whoever the couple's parents belong to, their lines end over the middle", () => {
    const [couple] = graph.children ?? [];
    const top = couple?.ports?.find(({ id }) => id === northPort("p:dad"));
    expect(top).toMatchObject({ x: (SIZES.person.width - 1) / 2 });
  });
});

/** What ELK would send back for `MODEL` (hand-made). */
const LAID_OUT: ElkNode = {
  children: [
    { ...SIZES.person, height: COUPLE, id: "p:dad", x: 24, y: 24 },
    { ...SIZES.person, id: "p:kid", x: 24, y: 236 },
  ],
  edges: [
    {
      id: "e:f:c:kid",
      sections: [
        {
          endPoint: { x: 118, y: 236 },
          id: "s1",
          startPoint: { x: 118, y: 24 + COUPLE },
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

  test("takes the block apart: him on top, her below, the union between", () => {
    expect(layout).toMatchObject({ height: 320, width: 452 });
    expect(nodes.get("p:dad")).toMatchObject({ x: 24, y: 24 });
    expect(nodes.get("p:mum")).toMatchObject({
      x: 24,
      y: 24 + SIZES.person.height + SEAM,
    });
    const union = nodes.get("u:f");
    expect((union?.y ?? 0) + (union?.height ?? 0) / 2).toBe(24 + COUPLE / 2);
  });

  test("draws the partners' lines itself, from each box to the union", () => {
    const dad = layout.edges.find(({ id }) => id === "e:f:p:dad");
    const mum = layout.edges.find(({ id }) => id === "e:f:p:mum");
    const x = 24 + SIZES.person.width / 2;
    const joint = { x, y: 24 + COUPLE / 2 };
    expect(dad?.points).toEqual([{ x, y: 24 + SIZES.person.height }, joint]);
    expect(mum?.points.at(-1)).toEqual(joint);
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
