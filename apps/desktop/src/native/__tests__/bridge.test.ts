import { describe, expect, it } from "bun:test";

import { ProgressBarStatus } from "@tauri-apps/api/window";

import { progressState } from "../activity";
import { askArguments, toMenuItems } from "../bridge";
import { platformOf } from "../platform";
import { accentValue, osGeneration } from "../system-look";

describe("platformOf", () => {
  it("reads the system from the user agent", () => {
    expect(
      platformOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit")
    ).toBe("macos");
    expect(
      platformOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edg/131.0")
    ).toBe("windows");
    expect(platformOf("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit")).toBe(
      "linux"
    );
  });
});

describe("accentValue", () => {
  it("accepts only a six-digit hex colour", () => {
    expect(accentValue("#0a84ff")).toBe("#0a84ff");
    expect(accentValue("red; background: url(x)")).toBeNull();
    expect(accentValue(null)).toBeNull();
  });
});

describe("osGeneration", () => {
  it("maps system versions to the generations the stylesheet knows", () => {
    expect(osGeneration("macos", 15)).toBe("15");
    expect(osGeneration("macos", 16)).toBe("26");
    expect(osGeneration("macos", 27)).toBe("26");
    expect(osGeneration("windows", 10)).toBe("10");
    expect(osGeneration("windows", 11)).toBe("11");
    expect(osGeneration("linux", 6)).toBeNull();
    expect(osGeneration("macos", null)).toBeNull();
  });
});

describe("askArguments", () => {
  it("puts the question in the title and the explanation in the text", () => {
    expect(
      askArguments({
        cancelLabel: "Abbrechen",
        confirmLabel: "Löschen",
        description: "Das lässt sich widerrufen.",
        title: "Anna Lindner löschen?",
      })
    ).toEqual([
      "Das lässt sich widerrufen.",
      {
        cancelLabel: "Abbrechen",
        okLabel: "Löschen",
        title: "Anna Lindner löschen?",
      },
    ]);
  });

  it("warns when agreeing deletes something", () => {
    const [, options] = askArguments({
      destructive: true,
      title: "Anna Lindner löschen?",
    });
    expect(options.kind).toBe("warning");
  });

  it("asks with the title alone when nothing explains it", () => {
    const [message, options] = askArguments({ title: "Verwerfen?" });
    expect(message).toBe("Verwerfen?");
    expect(options.title).toBeUndefined();
  });
});

describe("toMenuItems", () => {
  it("maps entries to native items and keeps their actions", () => {
    let ran = 0;
    const items = toMenuItems([
      {
        id: "open",
        label: "Öffnen",
        run: () => {
          ran += 1;
        },
        type: "item",
      },
      { type: "separator" },
      {
        disabled: true,
        id: "home",
        label: "Startperson",
        run: () => {},
        type: "item",
      },
    ]);
    expect(items).toHaveLength(3);
    expect(items[1]).toEqual({ item: "Separator" });
    expect(items[2]).toMatchObject({ enabled: false, text: "Startperson" });
    const [first] = items;
    if (first && "action" in first) {
      first.action?.("open");
    }
    expect(ran).toBe(1);
  });
});

describe("progressState", () => {
  it("maps long work to the bar on the app icon", () => {
    expect(progressState(0.256)).toEqual({
      progress: 26,
      status: ProgressBarStatus.Normal,
    });
    expect(progressState(null)).toEqual({
      status: ProgressBarStatus.Indeterminate,
    });
    expect(progressState("none")).toEqual({ status: ProgressBarStatus.None });
  });
});
