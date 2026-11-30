import { describe, expect, test } from "bun:test";

import {
  createMemoryStore,
  createRegistry,
  parseRegistry,
  REGISTRY_KEY,
  serialiseRegistry,
  sortProjects,
  toProjectRef,
} from "../registry";

const A = { id: "a", name: "Müller", updatedAt: 10 };
const B = { id: "b", name: "Schmidt", updatedAt: 20 };

describe("registry serialisation", () => {
  test("round-trips entries", () => {
    expect(parseRegistry(serialiseRegistry([A, B]))).toEqual([A, B]);
  });

  test("writes a versioned document without extra fields", () => {
    const withExtra = { ...A, handle: "not serialisable" };
    expect(JSON.parse(serialiseRegistry([withExtra]))).toEqual({
      projects: [A],
      version: 1,
    });
  });

  test("tolerates missing, corrupt and foreign data", () => {
    expect(parseRegistry(null)).toEqual([]);
    expect(parseRegistry("")).toEqual([]);
    expect(parseRegistry("{not json")).toEqual([]);
    expect(parseRegistry("[1,2]")).toEqual([]);
    expect(parseRegistry('{"projects":"nope"}')).toEqual([]);
  });

  test("drops invalid and duplicate entries", () => {
    const text = JSON.stringify({
      projects: [A, { id: "", name: "x", updatedAt: 1 }, { id: "c" }, null, A],
    });
    expect(parseRegistry(text)).toEqual([A]);
  });
});

describe("createRegistry", () => {
  test("upserts, renames and removes through the store", () => {
    const store = createMemoryStore();
    const registry = createRegistry(store);
    expect(registry.list()).toEqual([]);
    registry.upsert(A);
    registry.upsert(B);
    registry.upsert({ ...A, name: "Müller-Lüdenscheidt", updatedAt: 30 });
    expect(registry.list().map((entry) => entry.id)).toEqual(["b", "a"]);
    expect(registry.list()[1]?.name).toBe("Müller-Lüdenscheidt");
    registry.remove("b");
    registry.remove("missing");
    expect(registry.list()).toHaveLength(1);
    expect(parseRegistry(store.getItem(REGISTRY_KEY))).toEqual(registry.list());
  });
});

describe("project refs", () => {
  test("carry the location and sort newest first", () => {
    const refs = sortProjects([
      toProjectRef(A, "opfs"),
      { id: "n", location: "folder", name: "No date" },
      toProjectRef(B, "folder"),
    ]);
    expect(refs.map((ref) => ref.id)).toEqual(["b", "a", "n"]);
    expect(refs[0]).toEqual({
      id: "b",
      location: "folder",
      name: "Schmidt",
      updatedAt: 20,
    });
  });
});
