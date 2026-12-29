import { expect, test } from "bun:test";

import { visitsOfTwo } from "../ways";

const visit = (key: string, sort: number | null) => ({
  key,
  placeId: "p",
  sort,
  title: key,
  when: "",
});

test("two lives run apart until they meet, then together", () => {
  const wedding = visit("wedding", 30);
  const story = visitsOfTwo(
    [
      visit("his birth", 1),
      wedding,
      visit("his death", 60),
      visit("no date", null),
    ],
    [visit("her birth", 5), wedding, visit("her job", 40)],
    [wedding, visit("child", 32)]
  );
  expect(story.map(({ key, who }) => [key, who])).toEqual([
    ["his birth", [0]],
    ["her birth", [1]],
    ["wedding", [0, 1]],
    ["child", [0, 1]],
  ]);
});

test("without a dated event of the two there is no meeting, only their ways", () => {
  const story = visitsOfTwo([visit("a", 1)], [visit("b", 2)], []);
  expect(story.map(({ key }) => key)).toEqual(["a", "b"]);
});
