import { describe, expect, test } from "bun:test";

import { UUID_V7 } from "../../__tests__/support";
import { base64Of, dataUrlOf } from "../base64";
import { createIdFactory, DEMO_BASE_MS } from "../ids";
import { createRng, hashText } from "../prng";

describe("deterministic ids", () => {
  test("have UUIDv7 shape and increase", () => {
    const next = createIdFactory(42);
    const ids = Array.from({ length: 2000 }, () => next());
    expect(ids.every((id) => UUID_V7.test(id))).toBe(true);
    expect(ids.toSorted()).toEqual(ids);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("carry the fixed base timestamp", () => {
    const first = createIdFactory(1)();
    const millis = Number.parseInt(first.replaceAll("-", "").slice(0, 12), 16);
    expect(millis).toBe(DEMO_BASE_MS);
  });

  test("depend only on seed and counter", () => {
    const a = createIdFactory(7);
    const b = createIdFactory(7);
    const c = createIdFactory(8);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(createIdFactory(7)()).not.toBe(c());
  });
});

describe("seeded random numbers", () => {
  test("repeat for the same seed and stay in range", () => {
    const a = createRng(5);
    const b = createRng(5);
    const drawn = Array.from({ length: 500 }, () => a.int(3, 9));
    expect(drawn).toEqual(Array.from({ length: 500 }, () => b.int(3, 9)));
    expect(Math.min(...drawn)).toBe(3);
    expect(Math.max(...drawn)).toBe(9);
  });

  test("forks are independent of the order they are taken in", () => {
    const rng = createRng(11);
    const first = rng.fork("a").next();
    rng.next();
    expect(rng.fork("a").next()).toBe(first);
    expect(rng.fork("b").next()).not.toBe(first);
    expect(hashText("Urahn")).toBe(hashText("Urahn"));
  });

  test("refuse to pick from nothing", () => {
    expect(() => createRng(1).pick([])).toThrow("empty");
  });
});

describe("base64", () => {
  test("matches the platform encoder for every padding length", () => {
    for (const text of ["", "a", "ab", "abc", "abcd", "Größe ß"]) {
      const bytes = new TextEncoder().encode(text);
      expect(base64Of(bytes)).toBe(Buffer.from(bytes).toString("base64"));
    }
    expect(dataUrlOf(new Uint8Array([1, 2, 3]), "image/png")).toBe(
      "data:image/png;base64,AQID"
    );
  });
});
