import { describe, expect, test } from "bun:test";

import { routeOfVisit, visitOfRoute, withVisit } from "../history";
import type { Visit } from "../history";
import { formatRoute, parentRoute, parseRoute, sectionOf } from "../router";

describe("routes", () => {
  test("person pages belong to the persons section", () => {
    expect(sectionOf({ id: "p1", view: "person" })).toBe("persons");
    expect(sectionOf({ view: "graph" })).toBe("graph");
  });

  test("the edit mode of a person is part of the URL", () => {
    const route = parseRoute("#/person/p1/edit");
    expect(route).toEqual({ edit: true, id: "p1", view: "person" });
    expect(formatRoute(route)).toBe("#/person/p1/edit");
    expect(parseRoute("#/person/p1")).toEqual({ id: "p1", view: "person" });
    expect(parseRoute("#/person")).toEqual({ view: "persons" });
  });

  test("unknown hashes fall back to the overview", () => {
    expect(parseRoute("#/nonsense/1")).toEqual({ view: "overview" });
    expect(parseRoute("")).toEqual({ view: "overview" });
  });
});

describe("visit history", () => {
  test("only record pages count as visits", () => {
    expect(visitOfRoute({ id: "p1", view: "person" })).toEqual({
      id: "p1",
      kind: "person",
    });
    expect(visitOfRoute({ id: "f1", view: "families" })).toEqual({
      id: "f1",
      kind: "family",
    });
    expect(visitOfRoute({ view: "families" })).toBeNull();
    expect(visitOfRoute({ id: "p1", view: "graph" })).toBeNull();
    expect(visitOfRoute({ edit: true, id: "new", view: "person" })).toBeNull();
  });

  test("a revisit moves the record to the front without duplicates", () => {
    const first: Visit = { at: 1, id: "a", kind: "person" };
    const second: Visit = { at: 2, id: "b", kind: "place" };
    const again: Visit = { at: 3, id: "a", kind: "person" };
    const visits = withVisit(withVisit(withVisit([], first), second), again);
    expect(visits).toEqual([again, second]);
  });

  test("the history is capped", () => {
    let visits: Visit[] = [];
    for (let index = 0; index < 100; index += 1) {
      visits = withVisit(visits, {
        at: index,
        id: `p${index}`,
        kind: "person",
      });
    }
    expect(visits).toHaveLength(40);
    expect(visits[0]?.id).toBe("p99");
  });

  test("a visit leads back to its record page", () => {
    expect(routeOfVisit({ at: 1, id: "s1", kind: "source" })).toEqual({
      id: "s1",
      view: "sources",
    });
    expect(routeOfVisit({ at: 1, id: "p1", kind: "person" })).toEqual({
      id: "p1",
      view: "person",
    });
  });
});

describe("parentRoute", () => {
  test("a record sits below its register", () => {
    expect(parentRoute({ id: "p1", view: "person" })).toEqual({
      view: "persons",
    });
    expect(parentRoute({ id: "s1", view: "sources" })).toEqual({
      view: "sources",
    });
  });

  test("the edit mode sits below the person page", () => {
    expect(parentRoute({ edit: true, id: "p1", view: "person" })).toEqual({
      id: "p1",
      view: "person",
    });
    expect(parentRoute({ edit: true, id: "new", view: "person" })).toEqual({
      view: "persons",
    });
  });

  test("top-level pages and tree views have no parent", () => {
    expect(parentRoute({ view: "persons" })).toBeNull();
    expect(parentRoute({ id: "p1", view: "graph" })).toBeNull();
    expect(parentRoute({ id: "a", other: "b", view: "kinship" })).toBeNull();
  });
});
