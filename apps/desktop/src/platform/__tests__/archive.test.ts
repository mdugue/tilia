import { describe, expect, test } from "bun:test";

import { createArchiveAdapter, toDialogFilters } from "../archive";
import { createFakeDeps } from "./fakes";

describe("archive adapter", () => {
  test("filters use bare lower-case extensions", () => {
    const { text } = createFakeDeps();
    expect(toDialogFilters([".GED", "gdz"], text)).toEqual([
      { extensions: ["ged", "gdz"], name: "kindTree" },
    ]);
    expect(toDialogFilters(["jpg", "png"], text)).toEqual([
      { extensions: ["jpg", "png"], name: "jpg, png" },
    ]);
    expect(toDialogFilters([], text)).toBeUndefined();
  });

  test("on macOS media filters also name their kinds, for the Photos library", () => {
    const { text } = createFakeDeps();
    expect(
      toDialogFilters(["jpg", "heic", "mov", "pdf"], text, "macos")
    ).toEqual([
      {
        extensions: [
          "jpg",
          "heic",
          "mov",
          "pdf",
          "public.image",
          "public.movie",
        ],
        name: "jpg, heic, mov, pdf",
      },
    ]);
    expect(toDialogFilters(["ged"], text, "macos")).toEqual([
      { extensions: ["ged"], name: "kindGedcom" },
    ]);
    expect(toDialogFilters(["jpg"], text, "windows")).toEqual([
      { extensions: ["jpg"], name: "jpg" },
    ]);
  });

  test("pickFile reads every selected file", async () => {
    const deps = createFakeDeps();
    await deps.fs.writeFile("/home/a.ged", new Uint8Array([1]));
    await deps.fs.writeFile("/home/b.ged", new Uint8Array([2]));
    const files = createArchiveAdapter(deps.dialog, deps.fs, deps.text);

    deps.answers.open = ["/home/a.ged", "/home/b.ged"];
    const picked = await files.pickFile({
      extensions: ["ged"],
      multiple: true,
    });
    expect(picked).toEqual([
      { bytes: new Uint8Array([1]), name: "a.ged" },
      { bytes: new Uint8Array([2]), name: "b.ged" },
    ]);
    expect(deps.dialogOptions.at(-1)).toEqual({
      directory: false,
      filters: [{ extensions: ["ged"], name: "kindGedcom" }],
      multiple: true,
    });

    deps.answers.open = "/home/a.ged";
    expect(await files.pickFile({ extensions: ["ged"] })).toHaveLength(1);
    deps.answers.open = null;
    expect(await files.pickFile({ extensions: ["ged"] })).toEqual([]);
  });

  test("saveFile writes the bytes, or reports a cancelled dialog", async () => {
    const deps = createFakeDeps();
    const files = createArchiveAdapter(deps.dialog, deps.fs, deps.text);
    const file = {
      bytes: new Uint8Array([4, 2]),
      mimeType: "application/zip",
      name: "Meier.urahn",
    };

    expect(await files.saveFile(file)).toBe(false);
    expect(deps.fs.files.size).toBe(0);

    deps.answers.save = "/home/Meier.urahn";
    expect(await files.saveFile(file)).toBe(true);
    expect(deps.fs.files.get("/home/Meier.urahn")).toEqual(file.bytes);
    expect(deps.dialogOptions.at(-1)).toEqual({
      defaultPath: "Meier.urahn",
      filters: [{ extensions: ["urahn"], name: "kindProject" }],
    });
  });
});
