import { describe, expect, test } from "bun:test";

import type { ShellState } from "@urahn/ui";

import { buildMenuSpec, menuText } from "../menu";

const STATE: ShellState = {
  commands: [],
  hasProject: true,
  locale: "de",
  projectName: "Meier",
  recent: [],
  theme: "system",
  views: ["overview", "family", "places", "settings"],
  windowTitle: "Meier",
};

const recentOf = (state: ShellState) => {
  const [file] = buildMenuSpec(state, "windows");
  // The one submenu of "Datei".
  return file?.items?.find((item) => "items" in item);
};

describe("Zuletzt geöffnet", () => {
  test("lists the other projects, each opened by its id", () => {
    const menu = recentOf({
      ...STATE,
      recent: [{ id: "C:\\Stammbaum\\Wolf.urahn", name: "Wolf" }],
    });
    expect(menu).toMatchObject({
      enabled: true,
      items: [{ id: "project:C:\\Stammbaum\\Wolf.urahn", text: "Wolf" }],
    });
  });

  test("is greyed out without another project", () => {
    expect(recentOf(STATE)).toMatchObject({ enabled: false, items: [] });
  });

  test("keeps an ampersand in a name outside macOS", () => {
    expect(menuText("Meier & Schulz", "windows")).toBe("Meier && Schulz");
    expect(menuText("Meier & Schulz", "macos")).toBe("Meier & Schulz");
  });
});
