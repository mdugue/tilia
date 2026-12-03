import { describe, expect, test } from "bun:test";

import {
  createFolderRegistry,
  parseRegistry,
  serializeRegistry,
} from "../registry";
import { createFakeFs } from "./fakes";

describe("folder registry", () => {
  test("parsing tolerates damaged files and drops duplicates", () => {
    expect(parseRegistry("not json")).toEqual([]);
    expect(parseRegistry("[]")).toEqual([]);
    expect(parseRegistry('{"folders":"x"}')).toEqual([]);
    expect(parseRegistry('{"folders":["/a","/a",3,"","/b"]}')).toEqual([
      "/a",
      "/b",
    ]);
    expect(parseRegistry(serializeRegistry(["/a"]))).toEqual(["/a"]);
  });

  test("remember and forget persist to the registry file", async () => {
    const fs = createFakeFs();
    const registry = createFolderRegistry(
      fs,
      async () => await Promise.resolve("/config/urahn/projects.json")
    );
    expect(await registry.load()).toEqual([]);

    await registry.remember("/usb/Meier.urahn");
    await registry.remember("/usb/Meier.urahn");
    await registry.remember("/nas/Schmidt.urahn");
    expect(await registry.load()).toEqual([
      "/usb/Meier.urahn",
      "/nas/Schmidt.urahn",
    ]);

    await registry.forget("/usb/Meier.urahn");
    expect(await registry.load()).toEqual(["/nas/Schmidt.urahn"]);
  });
});
