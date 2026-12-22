import { expect, test } from "bun:test";

import { followed } from "../edit-page";

test("a changed record is followed where nobody typed", () => {
  const base = { govId: "", lat: "51.05", name: "Dresden" };
  const draft = { ...base, lat: "51,05" };
  const saved = { govId: "DRE", lat: "51.05", name: "Dresden" };
  expect(followed(draft, base, saved)).toEqual({ ...saved, lat: "51,05" });
});
