import { expect, test } from "bun:test";

import { fullViewPlace } from "../full-view";

test("another person's tree and another kind of tree keep the full view", () => {
  const tree = fullViewPlace({ id: "a", view: "family" });
  expect(tree).toBeString();
  expect(fullViewPlace({ id: "b", mode: "fan", view: "family" })).toBe(tree);
});

test("the next picture keeps the full view, another source does not", () => {
  const picture = fullViewPlace({ id: "a", view: "media" });
  expect(picture).toBeString();
  expect(fullViewPlace({ id: "b", view: "media" })).toBe(picture);
  expect(fullViewPlace({ id: "a", view: "sources" })).not.toBe(
    fullViewPlace({ id: "b", view: "sources" })
  );
});

test("editing is another place, and a tree is not edited in the full view", () => {
  expect(fullViewPlace({ edit: true, id: "a", view: "family" })).toBeNull();
  expect(fullViewPlace({ edit: true, id: "a", view: "media" })).not.toBe(
    fullViewPlace({ id: "a", view: "media" })
  );
});

test("a poster has it, the start of Gestalten and the lists do not", () => {
  expect(fullViewPlace({ kind: "tree", view: "poster" })).toBe("poster");
  expect(fullViewPlace({ view: "poster" })).toBeNull();
  expect(
    fullViewPlace({ kind: "tree", step: "register", view: "poster" })
  ).toBeNull();
  expect(fullViewPlace({ view: "media" })).toBeNull();
  expect(fullViewPlace({ mode: "list", view: "family" })).toBeNull();
});
