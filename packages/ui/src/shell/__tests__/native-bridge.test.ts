import { afterEach, describe, expect, test } from "bun:test";

import { confirm } from "../../lib/confirm";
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
      title: "Anna Lindner löschen?",
    });
    expect(agreed).toBe(true);
    expect(asked).toEqual([
      {
        cancelLabel: "Abbrechen",
        confirmLabel: "Löschen",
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
