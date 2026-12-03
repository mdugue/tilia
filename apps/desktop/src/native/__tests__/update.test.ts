import { describe, expect, it } from "bun:test";

import { downloadProgress } from "../update";

describe("downloadProgress", () => {
  it("adds the chunks up to the announced length", () => {
    const progress = downloadProgress();
    expect(progress({ data: { contentLength: 200 }, event: "Started" })).toBe(
      0
    );
    expect(progress({ data: { chunkLength: 50 }, event: "Progress" })).toBe(
      0.25
    );
    expect(progress({ data: { chunkLength: 150 }, event: "Progress" })).toBe(1);
    expect(progress({ event: "Finished" })).toBe(1);
  });

  it("has no fraction while the length is unknown", () => {
    const progress = downloadProgress();
    expect(progress({ data: {}, event: "Started" })).toBeNull();
    expect(
      progress({ data: { chunkLength: 50 }, event: "Progress" })
    ).toBeNull();
    expect(progress({ event: "Finished" })).toBe(1);
  });

  it("never reports more than all of it", () => {
    const progress = downloadProgress();
    progress({ data: { contentLength: 100 }, event: "Started" });
    expect(progress({ data: { chunkLength: 130 }, event: "Progress" })).toBe(1);
  });
});
