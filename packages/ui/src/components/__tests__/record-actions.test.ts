import { afterEach, beforeEach, expect, test } from "bun:test";

import { mediaItems, openTreeStore } from "@urahn/core";
import type { OpenProject } from "@urahn/core";
import {
  createBunSqliteTestAdapter,
  createMemoryMediaStore,
} from "@urahn/core/testing";

import { setNativeBridge } from "../../shell/native-bridge";
import { refresh, useApp } from "../../state/app";
import { currentRoute, navigate } from "../../state/router";
import { deleteRecord } from "../record-actions";

const location = { hash: "" };
const HOST = {
  HashChangeEvent: class extends Event {},
  history: {
    replaceState: (_state: unknown, _title: string, address: string) => {
      location.hash = address;
    },
    state: null,
  },
  location,
};
const before = Object.keys(HOST).map(
  (name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)] as const
);

beforeEach(() => {
  for (const [name, value] of Object.entries(HOST)) {
    Object.defineProperty(globalThis, name, {
      configurable: true,
      value,
      writable: true,
    });
  }
  setNativeBridge({ confirm: async () => await Promise.resolve(true) });
});

afterEach(() => {
  setNativeBridge({});
  useApp.setState({ draft: null, project: null, snapshot: null, store: null });
  for (const [name, descriptor] of before) {
    if (descriptor) {
      Object.defineProperty(globalThis, name, descriptor);
    } else {
      Reflect.deleteProperty(globalThis, name);
    }
  }
});

test("a deleted file's page is left, also when its bytes cannot be removed", async () => {
  const db = createBunSqliteTestAdapter();
  const store = await openTreeStore(db, { name: "Test" });
  const project: OpenProject = {
    db,
    media: {
      ...createMemoryMediaStore(),
      list: async () => await Promise.reject(new Error("The folder is locked")),
    },
    ref: { id: "test", location: "opfs", name: "Test" },
  };
  useApp.setState({ draft: null, project, store });
  const id = await store.write((tx) =>
    tx.insert(mediaItems, {
      byteSize: 1,
      fileExtension: "jpg",
      mimeType: "image/jpeg",
      sha256: "0".repeat(64),
      title: "Taufbuch",
    })
  );
  await refresh();
  navigate({ id, view: "media" });
  expect(currentRoute()).toMatchObject({ id, view: "media" });

  await deleteRecord("media", id);
  expect(useApp.getState().snapshot?.media.has(id)).toBe(false);
  expect(currentRoute()).toEqual({ view: "media" });
});
