import { expect, test } from "bun:test";

import { NOTHING_LEFT_OUT } from "../families";
import {
  keptPerson,
  keptPoster,
  parseKept,
  withPerson,
  withPoster,
} from "../kept";

const EMPTY = parseKept(null);

test("what was chosen is read again as it was stored", () => {
  const left = {
    apart: true,
    branches: [{ personId: "g", way: "up" as const }],
    families: { b: "none" as const },
  };
  const kept = withPoster(
    withPerson(EMPTY, "t", { left, reach: null }),
    "stems:everyone:t",
    { paper: "A2", recipients: "Für Oma\nFür Opa", title: "Wir" }
  );
  const read = parseKept(JSON.stringify(kept));
  expect(read).toEqual(kept);
  // "All relatives" is a choice, not the lack of one.
  expect(keptPerson(read, "t").reach).toBeNull();
  expect(keptPerson(read, "someone").reach).toBeUndefined();
});

test("what is back to its start is not kept", () => {
  const person = withPerson(EMPTY, "t", { left: NOTHING_LEFT_OUT, reach: 3 });
  expect(withPerson(person, "t", { left: NOTHING_LEFT_OUT })).toEqual(EMPTY);
  const poster = withPoster(EMPTY, "p", { mark: "m", title: "Wir" });
  const untitled = withPoster(poster, "p", { title: null });
  expect(keptPoster(untitled, "p")).toEqual({ mark: "m" });
  expect(withPoster(untitled, "p", { mark: null })).toEqual(EMPTY);
});

test("a stored value that cannot be read is left out", () => {
  expect(parseKept("{")).toEqual(EMPTY);
  expect(parseKept("[1]")).toEqual(EMPTY);
  expect(
    parseKept(
      JSON.stringify({
        last: { id: "t", kind: "stems", part: "ancestors" },
        persons: { t: { left: { branches: [1], families: { b: "all" } } } },
      })
    )
  ).toEqual({
    last: null,
    persons: { t: { left: NOTHING_LEFT_OUT } },
    posters: {},
  });
});
