import { afterEach, describe, expect, test } from "bun:test";

import { toNativeEntries } from "../../components/context-menu";
import { confirm } from "../../lib/confirm";
import { asLongWork, startLongWork } from "../../lib/long-work";
import { setNativeBridge } from "../native-bridge";
import type { NativeConfirmOptions } from "../native-bridge";

afterEach(() => {
  setNativeBridge({});
});

describe("confirm", () => {
  test("asks the native shell when one answers questions", async () => {
    const asked: NativeConfirmOptions[] = [];
    setNativeBridge({
      confirm: async (options) => {
        asked.push(options);
        return await Promise.resolve(true);
      },
    });
    const agreed = await confirm({
      cancelLabel: "Abbrechen",
      confirmLabel: "Löschen",
      destructive: true,
      title: "Anna Lindner löschen?",
    });
    expect(agreed).toBe(true);
    expect(asked).toEqual([
      {
        cancelLabel: "Abbrechen",
        confirmLabel: "Löschen",
        destructive: true,
        title: "Anna Lindner löschen?",
      },
    ]);
  });

  test("passes a refusal on", async () => {
    setNativeBridge({ confirm: async () => await Promise.resolve(false) });
    expect(await confirm({ cancelLabel: "Nein", title: "Verwerfen?" })).toBe(
      false
    );
  });
});

const run = (): void => {
  // Never called: the tests only look at the entries.
};

describe("long work", () => {
  test("shows on the app icon and ends with a notice", async () => {
    const seen: unknown[] = [];
    setNativeBridge({
      notify: (notice) => {
        seen.push(notice);
      },
      progress: (fraction) => {
        seen.push(fraction);
      },
    });
    const result = await asLongWork(
      async () => await Promise.resolve("done"),
      () => ({ title: "Import abgeschlossen" })
    );
    expect(result).toBe("done");
    expect(seen).toEqual([null, "none", { title: "Import abgeschlossen" }]);
  });

  test("keeps the icon while another work is still running", () => {
    const seen: unknown[] = [];
    setNativeBridge({
      progress: (fraction) => {
        seen.push(fraction);
      },
    });
    const first = startLongWork();
    const second = startLongWork();
    second.report(1.4);
    first.end();
    first.end();
    first.report(0.5);
    expect(seen).toEqual([null, null, 1]);
    second.end();
    expect(seen).toEqual([null, null, 1, "none"]);
  });

  test("clears the icon without a notice when the work fails", async () => {
    const seen: unknown[] = [];
    setNativeBridge({
      notify: (notice) => {
        seen.push(notice);
      },
      progress: (fraction) => {
        seen.push(fraction);
      },
    });
    let message = "";
    try {
      await asLongWork(
        async () => await Promise.reject(new Error("unreadable")),
        () => ({ title: "never" })
      );
    } catch (error) {
      message = error instanceof Error ? error.message : "";
    }
    expect(message).toBe("unreadable");
    expect(seen).toEqual([null, "none"]);
  });
});

describe("context menu entries", () => {
  test("draw a line above a new group and above what destroys", () => {
    const entries = toNativeEntries([
      { id: "add", label: "Person hinzufügen", run },
      { id: "fit", label: "Einpassen", run, separated: true },
      { destructive: true, id: "delete", label: "Löschen …", run },
    ]);
    expect(entries.map((entry) => entry.type)).toEqual([
      "item",
      "separator",
      "item",
      "separator",
      "item",
    ]);
  });
});
