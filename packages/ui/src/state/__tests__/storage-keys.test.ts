import { expect, test } from "bun:test";

import { forgetIgnoredIssues, useSanityStore } from "../../views/sanity/store";
import {
  figuresKey,
  forgetProjectKeys,
  previewFeatureKey,
  projectKey,
  projectKeys,
  STORAGE_KEYS,
} from "../storage-keys";

test("persisted names keep their old spelling", () => {
  expect(STORAGE_KEYS.lastProject).toBe("tilia.lastProject");
  expect(STORAGE_KEYS.lifeCard).toBe("urahn.life-card");
  expect(STORAGE_KEYS.errorReports).toBe("urahn.error-reports");
  expect(STORAGE_KEYS.characterKeys).toBe("urahn.character-keys");
  expect(previewFeatureKey("x")).toBe("tilia.preview.x");
  expect(projectKey("focus", "p1")).toBe("tilia.focus.p1");
  expect(figuresKey("p1", "de")).toBe("tilia.figures.p1.de");
});

test("a deleted project takes every key of its own along", () => {
  const removed: string[] = [];
  forgetProjectKeys("p1", (key) => {
    removed.push(key);
  });
  expect(removed.toSorted()).toEqual(
    [
      "tilia.backup.p1",
      "tilia.backup-since.p1",
      "tilia.designs.p1",
      "tilia.file-behind.p1",
      "tilia.filters.p1",
      "tilia.firstSteps.p1",
      "tilia.focus.p1",
      "tilia.name.p1",
      "tilia.picked.p1",
      "tilia.posters.p1",
      "tilia.recent.p1",
      "tilia.tree.p1",
      "tilia.figures.p1.de",
      "tilia.figures.p1.en",
      "tilia.figures.p1.es",
      "tilia.figures.p1.fr",
      "tilia.figures.p1.pt",
    ].toSorted()
  );
  expect(projectKeys("p2").some((key) => key.includes("p1"))).toBe(false);
});

test("a deleted project takes its ignored issues along, and only its own", () => {
  useSanityStore.setState({ ignored: { p1: ["a"], p2: ["b"] } });
  forgetIgnoredIssues("p1");
  expect(useSanityStore.getState().ignored).toEqual({ p2: ["b"] });
  forgetIgnoredIssues("p3");
  expect(useSanityStore.getState().ignored).toEqual({ p2: ["b"] });
});
