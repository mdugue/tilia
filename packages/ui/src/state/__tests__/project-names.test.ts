import { expect, test } from "bun:test";

import type { ProjectRef } from "@urahn/core";

import { withNames } from "../project-names";

const folder = (name: string): ProjectRef => ({
  id: `/Urahn/${name}.urahn`,
  location: "folder",
  name,
});

test("a folder copied by hand is told apart from its original", () => {
  const original = folder("Lindner");
  const copy = folder("Lindner 2025");
  expect(withNames([original, copy], () => "Lindner")).toEqual([
    original,
    { ...copy, folderName: "Lindner 2025", name: "Lindner" },
  ]);
});
