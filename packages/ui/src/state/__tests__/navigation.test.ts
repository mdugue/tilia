import { beforeAll, describe, expect, test } from "bun:test";

import { routeShown } from "../../shell/nav";
import { routeOfVisit, visitOfRoute, withVisit } from "../history";
import type { Visit } from "../history";
import {
  editStateOf,
  formatRoute,
  nameTree,
  navigationKind,
  parentRoute,
  parseRoute,
  sectionOf,
  staysInTreeEdit,
} from "../router";

// Another test file may have opened a project.
beforeAll(() => {
  nameTree(null);
});

describe("routes", () => {
  test("the pages of persons and families belong to the family", () => {
    expect(sectionOf({ id: "p1", view: "person" })).toBe("family");
    expect(sectionOf({ id: "f1", view: "families" })).toBe("family");
    expect(sectionOf({ mode: "fan", view: "family" })).toBe("family");
  });

  test("the edit mode of a person is part of the URL", () => {
    const route = parseRoute("#/person/p1/edit");
    expect(route).toEqual({ edit: true, id: "p1", view: "person" });
    expect(formatRoute(route)).toBe("#/person/p1/edit");
    expect(parseRoute("#/person/p1")).toEqual({ id: "p1", view: "person" });
    expect(parseRoute("#/person")).toEqual({ mode: "list", view: "family" });
  });

  test("the lenses share one page", () => {
    expect(parseRoute("#/family")).toEqual({ view: "family" });
    expect(formatRoute({ view: "family" })).toBe("#/family");
    expect(parseRoute("#/family/fan/p1")).toEqual({
      id: "p1",
      mode: "fan",
      view: "family",
    });
    expect(formatRoute({ id: "p1", view: "family" })).toBe("#/family/graph/p1");
    expect(parseRoute("#/family/graph/p1")).toEqual({
      id: "p1",
      mode: "graph",
      view: "family",
    });
    expect(formatRoute({ mode: "pedigree", view: "family" })).toBe(
      "#/family/pedigree"
    );
  });

  test("the tree's address says which branches are open and what it shows", () => {
    const route = parseRoute(
      "#/family/graph/p1?open=up:p2,down:p3&siblings=1&partners=0&circle=1"
    );
    expect(route).toEqual({
      circle: true,
      id: "p1",
      mode: "graph",
      open: ["up:p2", "down:p3"],
      partners: false,
      siblings: true,
      view: "family",
    });
    expect(formatRoute(route)).toBe(
      "#/family/graph/p1?open=up%3Ap2,down%3Ap3&siblings=1&partners=0&circle=1"
    );
    expect(parseRoute(formatRoute(route))).toEqual(route);
    expect(parseRoute("#/family?open=up:p2")).toEqual({
      open: ["up:p2"],
      view: "family",
    });
    expect(formatRoute({ open: [], view: "family" })).toBe("#/family");
    expect(parseRoute("#/family/graph/p1?open=&siblings=yes")).toEqual({
      id: "p1",
      mode: "graph",
      siblings: false,
      view: "family",
    });
  });

  test("a chart's address names its generations", () => {
    const route = parseRoute("#/family/fan/p1?generations=7");
    expect(route).toEqual({
      generations: 7,
      id: "p1",
      mode: "fan",
      view: "family",
    });
    expect(formatRoute(route)).toBe("#/family/fan/p1?generations=7");
    expect(
      formatRoute({ generations: 4, id: "p1", siblings: true, view: "family" })
    ).toBe("#/family/graph/p1?siblings=1&generations=4");
    // Left out, or not a number of generations: the viewer's setting decides.
    for (const query of [
      "",
      "?generations=",
      "?generations=0",
      "?generations=x",
      "?generations=2.5",
      "?generations=-3",
    ]) {
      expect(parseRoute(`#/family/fan/p1${query}`)).toEqual({
        id: "p1",
        mode: "fan",
        view: "family",
      });
    }
  });

  test("the tree with its empty places has an edit address of its own", () => {
    const route = parseRoute("#/family/fan/p1/edit");
    expect(route).toEqual({
      edit: true,
      id: "p1",
      mode: "fan",
      view: "family",
    });
    expect(formatRoute(route)).toBe("#/family/fan/p1/edit");
    expect(
      formatRoute({ edit: true, id: "p1", siblings: true, view: "family" })
    ).toBe("#/family/graph/p1/edit?siblings=1");
    expect(parseRoute("#/family/graph/p1/edit?open=up:p2")).toEqual({
      edit: true,
      id: "p1",
      mode: "graph",
      open: ["up:p2"],
      view: "family",
    });
    // Without a person there is nothing to edit around.
    expect(formatRoute({ edit: true, view: "family" })).toBe("#/family");
  });

  test("the poster's address says what it shows and around whom", () => {
    const route = parseRoute("#/poster/p1?kind=fan&part=both");
    expect(route).toEqual({
      id: "p1",
      kind: "fan",
      part: "both",
      view: "poster",
    });
    expect(parseRoute(formatRoute(route))).toEqual(route);
    expect(formatRoute({ view: "poster" })).toBe("#/poster");
    expect(sectionOf(route)).toBe("poster");
    const register = parseRoute("#/poster/p1/register?kind=fan&part=both");
    expect(register).toEqual({
      id: "p1",
      kind: "fan",
      part: "both",
      step: "register",
      view: "poster",
    });
    expect(formatRoute(register)).toBe(
      "#/poster/p1/register?kind=fan&part=both"
    );
    expect(parseRoute("#/poster/p1/print")).toMatchObject({ step: "print" });
    expect(parseRoute("#/poster/p1/other")).not.toHaveProperty("step", "print");
    const plain = parseRoute("#/poster/p1?kind=stems&highlight=none");
    expect(plain).toMatchObject({ plain: true });
    expect(formatRoute(plain)).toBe("#/poster/p1?kind=stems&highlight=none");
  });

  test("a page an app built on Urahn adds has an address", () => {
    const route = parseRoute("#/extra/leads");
    expect(route).toEqual({ page: "leads", view: "extra" });
    expect(formatRoute(route)).toBe("#/extra/leads");
    // Urahn itself has none, so the address leads to the overview.
    expect(routeShown(route)).toBe(false);
  });

  test("links to the former pages of the tree and of the persons still work", () => {
    expect(parseRoute("#/tree/fan/p1")).toEqual(parseRoute("#/family/fan/p1"));
    expect(parseRoute("#/persons")).toEqual(parseRoute("#/family/list"));
  });

  test("a page change is deeper, back up or sideways", () => {
    const register = { mode: "list", view: "family" } as const;
    const person = { id: "p1", view: "person" } as const;
    expect(navigationKind(register, person)).toBe("nav-forward");
    expect(navigationKind(person, register)).toBe("nav-back");
    expect(navigationKind(person, { ...person, edit: true })).toBe(
      "nav-forward"
    );
    expect(navigationKind(person, { id: "p2", view: "person" })).toBe(
      "nav-forward"
    );
    expect(navigationKind(person, { id: "p2", view: "person" }, true)).toBe(
      "nav-back"
    );
    // Every lens is above the pages of the persons, not beside them.
    expect(navigationKind(person, { view: "family" })).toBe("nav-back");
    expect(navigationKind(person, { view: "places" })).toBe("nav-lateral");
    expect(
      navigationKind({ view: "family" }, { mode: "fan", view: "family" })
    ).toBe("nav-lateral");
  });

  test("unknown hashes fall back to the overview", () => {
    expect(parseRoute("#/nonsense/1")).toEqual({ view: "overview" });
    expect(parseRoute("")).toEqual({ view: "overview" });
  });
});

describe("editStateOf", () => {
  test("a record's page and a person's tree have an edit state", () => {
    expect(editStateOf({ id: "p1", view: "person" })).toEqual({
      edit: true,
      id: "p1",
      view: "person",
    });
    expect(editStateOf({ id: "f1", view: "families" })).toEqual({
      edit: true,
      id: "f1",
      view: "families",
    });
    expect(editStateOf({ id: "p1", mode: "fan", view: "family" })).toEqual({
      edit: true,
      id: "p1",
      mode: "fan",
      view: "family",
    });
  });

  test("registers, tools and a person who is not created have none", () => {
    expect(editStateOf({ mode: "list", view: "family" })).toBeNull();
    expect(editStateOf({ view: "overview" })).toBeNull();
    expect(editStateOf({ view: "family" })).toBeNull();
    expect(editStateOf({ id: "new", view: "person" })).toBeNull();
  });

  test("a place that is edited already is left as it is", () => {
    expect(editStateOf({ edit: true, id: "p1", view: "person" })).toBeNull();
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
    expect(visitOfRoute({ view: "places" })).toBeNull();
    expect(visitOfRoute({ id: "p1", view: "family" })).toBeNull();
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
      mode: "list",
      view: "family",
    });
    expect(parentRoute({ id: "s1", view: "sources" })).toEqual({
      view: "sources",
    });
  });

  test("every record has an edit page below its own page", () => {
    for (const view of ["families", "places", "sources", "media"] as const) {
      const edit = parseRoute(`#/${view}/r1/edit`);
      expect(edit).toEqual({ edit: true, id: "r1", view });
      expect(formatRoute(edit)).toBe(`#/${view}/r1/edit`);
      expect(parentRoute(edit)).toEqual({ id: "r1", view });
      expect(navigationKind({ id: "r1", view }, edit)).toBe("nav-forward");
    }
  });

  test("the edit mode sits below the person page", () => {
    expect(parentRoute({ edit: true, id: "p1", view: "person" })).toEqual({
      id: "p1",
      view: "person",
    });
    expect(parentRoute({ edit: true, id: "new", view: "person" })).toEqual({
      mode: "list",
      view: "family",
    });
  });

  test("the tree with its empty places sits below the tree", () => {
    const edit = parseRoute("#/family/fan/p1/edit?siblings=1");
    expect(parentRoute(edit)).toEqual(parseRoute("#/family/fan/p1?siblings=1"));
  });

  test("moving on inside the tree's edit mode is no step of its own", () => {
    const edit = parseRoute("#/family/graph/p1/edit");
    expect(staysInTreeEdit(edit, parseRoute("#/family/graph/p2/edit"))).toBe(
      true
    );
    expect(staysInTreeEdit(edit, parseRoute("#/family/fan/p1/edit"))).toBe(
      true
    );
    // Entering and leaving the mode are steps, and so is any other page.
    expect(staysInTreeEdit(parseRoute("#/family/graph/p1"), edit)).toBe(false);
    expect(staysInTreeEdit(edit, parseRoute("#/family/graph/p1"))).toBe(false);
    expect(staysInTreeEdit(edit, parseRoute("#/person/p1/edit"))).toBe(false);
  });

  test("top-level pages and tree views have no parent", () => {
    expect(parentRoute({ mode: "list", view: "family" })).toBeNull();
    expect(parentRoute({ id: "p1", view: "family" })).toBeNull();
    expect(parentRoute({ id: "a", other: "b", view: "kinship" })).toBeNull();
  });
});
