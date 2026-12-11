import { expect, test } from "bun:test";

import { summarizeKept } from "../kept-structures";

test("kept structures are grouped in words, tags only where words cannot say it", () => {
  expect(
    summarizeKept({
      _APID: 2,
      _META: 1,
      ALIA: 1,
      CITY: 2,
      SLGS: 3,
      SUBM: 1,
    })
  ).toEqual({
    groups: [
      { count: 3, group: "programs", tags: ["_APID", "_META"] },
      { count: 1, group: "submitter", tags: [] },
      { count: 2, group: "contact", tags: [] },
      { count: 3, group: "ordinances", tags: [] },
      { count: 1, group: "other", tags: ["ALIA"] },
    ],
    total: 10,
  });
});

test("nothing kept, nothing to say", () => {
  expect(summarizeKept({})).toEqual({ groups: [], total: 0 });
});
