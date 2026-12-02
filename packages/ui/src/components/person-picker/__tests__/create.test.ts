import { expect, test } from "bun:test";

import { nameFromText } from "../create";

test("reads a typed name as given names and surname", () => {
  expect(nameFromText("Anna Maria Wolf")).toEqual({
    given: "Anna Maria",
    surname: "Wolf",
  });
  expect(nameFromText("  Wolf,  Anna Maria ")).toEqual({
    given: "Anna Maria",
    surname: "Wolf",
  });
  expect(nameFromText("Anna")).toEqual({ given: "Anna", surname: null });
});
