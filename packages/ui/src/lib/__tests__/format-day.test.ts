import { describe, expect, it } from "bun:test";

import { formatDay } from "../format-day";

const DAY = new Date(2026, 11, 1, 12);

describe("formatDay", () => {
  it("puts the day first in English, like the historical dates", () => {
    expect(formatDay(DAY, "en")).toBe("1 Dec 2026");
  });

  it("follows the habits of the language", () => {
    expect(formatDay(DAY, "de")).toBe("01.12.2026");
    expect(formatDay(DAY, "fr")).toBe("1 déc. 2026");
  });

  it("takes a timestamp", () => {
    expect(formatDay(DAY.getTime(), "en")).toBe("1 Dec 2026");
  });
});
