import { expect, test } from "bun:test";

import { noteFigures } from "../seen";

test("a figure counts as changed from the last visit until the day ends", () => {
  const first = noteFigures(null, { longest: "89" }, 10);
  expect(first.changed).toEqual([]);

  const nextDay = noteFigures(first, { longest: "103", average: "47" }, 11);
  expect(nextDay.changed).toEqual(["longest"]);

  const later = noteFigures(nextDay, { longest: "103", average: "48" }, 11);
  expect(later.changed.toSorted()).toEqual(["average", "longest"]);

  expect(
    noteFigures(later, { longest: "103", average: "48" }, 12).changed
  ).toEqual([]);
});
