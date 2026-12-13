import { describe, expect, test } from "bun:test";

import { buildInfoDefine } from "../../../scripts/build-info";
import { buildInfo, buildLine } from "../build-info";

describe("build info", () => {
  test("the build writes version, short commit and day", () => {
    const define = buildInfoDefine({
      builtAt: new Date("2026-12-13T09:40:00Z"),
      commit: "24bab7a1234567890abcdef",
      version: "0.4.0",
    });
    expect(JSON.parse(define.__URAHN_BUILD__ ?? "")).toEqual({
      commit: "24bab7a",
      day: "2026-12-13",
      version: "0.4.0",
    });
  });

  test("without a commit the build leaves it out", () => {
    const define = buildInfoDefine({
      builtAt: new Date("2026-12-13T09:40:00Z"),
      version: "0.4.0",
    });
    expect(JSON.parse(define.__URAHN_BUILD__ ?? "")).toEqual({
      day: "2026-12-13",
      version: "0.4.0",
    });
  });

  test("the line to copy is the same in every language", () => {
    expect(
      buildLine(
        { commit: "24bab7a", day: "2026-12-13", version: "0.4.0" },
        "web"
      )
    ).toBe("Urahn 0.4.0 · 24bab7a · 2026-12-13 · web");
    expect(buildLine({ day: "2026-12-13", version: "0.4.0" }, "desktop")).toBe(
      "Urahn 0.4.0 · 2026-12-13 · desktop"
    );
  });

  test("outside a build there is nothing to show", () => {
    expect(buildInfo).toBeUndefined();
  });
});
