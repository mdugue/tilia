import { describe, expect, test } from "bun:test";

describe("bun:test setup", () => {
  test("runs TypeScript tests", () => {
    const sum: number = 1 + 1;
    expect(sum).toBe(2);
  });
});
