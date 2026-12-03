import { describe, expect, test } from "bun:test";

import { backupLevel, DUE_AGE_MS, DUE_CHANGES } from "../backup";

const NOW = 1_800_000_000_000;
const RECENT = NOW - 60_000;

describe("backupLevel", () => {
  test("nothing changed is calm, with or without a backup", () => {
    expect(
      backupLevel({ changes: 0, lastBackup: null, now: NOW, oldest: null })
    ).toBe("calm");
    expect(
      backupLevel({ changes: 0, lastBackup: RECENT, now: NOW, oldest: null })
    ).toBe("calm");
  });

  test("a few fresh changes are calm", () => {
    expect(
      backupLevel({
        changes: DUE_CHANGES - 1,
        lastBackup: null,
        now: NOW,
        oldest: RECENT,
      })
    ).toBe("calm");
  });

  test("many changes make a backup due, urgent if there is none", () => {
    const many = { changes: DUE_CHANGES, now: NOW, oldest: RECENT };
    expect(backupLevel({ ...many, lastBackup: RECENT })).toBe("due");
    expect(backupLevel({ ...many, lastBackup: null })).toBe("urgent");
  });

  test("one change that has waited a week makes a backup due", () => {
    const old = { changes: 1, now: NOW, oldest: NOW - DUE_AGE_MS };
    expect(backupLevel({ ...old, lastBackup: NOW - 2 * DUE_AGE_MS })).toBe(
      "due"
    );
    expect(backupLevel({ ...old, lastBackup: null })).toBe("urgent");
  });
});
