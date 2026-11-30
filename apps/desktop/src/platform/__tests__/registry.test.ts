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
      async () => await Promise.resolve("/config/tilia/projects.json")
    );
    expect(await registry.load()).toEqual([]);

    await registry.remember("/usb/Meier.tilia");
    await registry.remember("/usb/Meier.tilia");
    await registry.remember("/nas/Schmidt.tilia");
    expect(await registry.load()).toEqual([
      "/usb/Meier.tilia",
      "/nas/Schmidt.tilia",
    ]);

    await registry.forget("/usb/Meier.tilia");
    expect(await registry.load()).toEqual(["/nas/Schmidt.tilia"]);
  });
});
