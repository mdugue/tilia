import { expect, test } from "bun:test";

import { mediaItems } from "../../schema";
import { openTreeStore } from "../../store/store";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "../../testing";
import { MISSING_FILE, supplyMissingMedia, waitingMedia } from "../service";

test("a file waits for its umlauts however they are written", async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const mediaId = await store.write((tx) =>
    tx.insert(mediaItems, {
      byteSize: 0,
      fileExtension: "jpg",
      mimeType: "image/jpeg",
      originalName: "Bilder/Müller.jpg".normalize("NFC"),
      sha256: MISSING_FILE,
    })
  );
  const supplied = await supplyMissingMedia(
    { files: createMemoryMediaStore(), store },
    { bytes: Uint8Array.from([1, 2, 3]), name: "Müller.jpg".normalize("NFD") },
    await waitingMedia(store)
  );
  expect(supplied).toBe(mediaId);
});
