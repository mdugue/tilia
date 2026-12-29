import { describe, expect, test } from "bun:test";

import {
  addFamily,
  addPerson,
  addPlace,
  addSource,
  openTreeStore,
} from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import { documentTitle, windowTitle } from "../page-title";

/** Stands in for i18n: the key's last part, with its values after it. */
const translate = (key: string, values?: Record<string, string>): string => {
  const last = key.split(/[.:]/u).at(-1) ?? key;
  if (last === "edit") {
    return `${values?.name} bearbeiten`;
  }
  if (last === "ancestors") {
    return `ancestors of ${values?.name}`;
  }
  if (last === "pair") {
    return `${values?.first} und ${values?.second}`;
  }
  return last;
};

const tree = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const ids = await store.write((tx) => {
    const anna = addPerson(tx, { name: { given: "Anna", surname: "Lindner" } });
    const kurt = addPerson(tx, { name: { given: "Kurt", surname: "Wolf" } });
    const family = addFamily(tx, { partner1Id: anna });
    const land = addPlace(tx, { name: "Sachsen", type: "state" });
    const town = addPlace(tx, {
      name: "Lindenau",
      parentId: land,
      type: "city",
    });
    const church = addPlace(tx, {
      name: "St. Marien",
      parentId: town,
      type: "building",
    });
    const source = addSource(tx, { title: "Kirchenbuch Lindenau" });
    return { anna, church, family, kurt, source };
  });
  return { ids, snapshot: await store.snapshot() };
};

describe("documentTitle", () => {
  test("names the record first, then the project and the app", async () => {
    const { ids, snapshot } = await tree();
    const title = (route: Parameters<typeof documentTitle>[0]) =>
      documentTitle(route, snapshot, "Meine Familie", translate);
    expect(title({ id: ids.anna, view: "person" })).toBe(
      "Anna Lindner – Meine Familie – Urahn"
    );
    expect(title({ edit: true, id: ids.anna, view: "person" })).toBe(
      "Anna Lindner bearbeiten – Meine Familie – Urahn"
    );
    expect(title({ id: ids.family, view: "families" })).toBe(
      "Anna Lindner ∞ unknownPartner – Meine Familie – Urahn"
    );
    expect(title({ id: ids.church, view: "places" })).toBe(
      "St. Marien, Lindenau – Meine Familie – Urahn"
    );
    expect(title({ id: ids.source, view: "sources" })).toBe(
      "Kirchenbuch Lindenau – Meine Familie – Urahn"
    );
  });

  test("names the view, and the person a tree is built around", async () => {
    const { ids, snapshot } = await tree();
    const title = (route: Parameters<typeof documentTitle>[0]) =>
      documentTitle(route, snapshot, "Meine Familie", translate);
    expect(title({ mode: "list", view: "family" })).toBe(
      "persons – Meine Familie – Urahn"
    );
    expect(title({ view: "family" })).toBe("graph – Meine Familie – Urahn");
    expect(title({ id: ids.anna, mode: "fan", view: "family" })).toBe(
      "Anna Lindner – fan – Meine Familie – Urahn"
    );
    expect(title({ id: ids.anna, other: ids.kurt, view: "kinship" })).toBe(
      "Anna Lindner und Kurt Wolf – kinship – Meine Familie – Urahn"
    );
  });

  // Every poster is one entry in the history: its title says which.
  test("names a poster by whose part and which kind it shows", async () => {
    const { ids, snapshot } = await tree();
    const title = (route: Parameters<typeof documentTitle>[0]) =>
      documentTitle(route, snapshot, "M", translate);
    expect(
      title({ id: ids.anna, kind: "fan", part: "ancestors", view: "poster" })
    ).toBe("ancestors of Anna Lindner – fan – poster – M – Urahn");
    expect(
      title({ format: "card", id: ids.anna, kind: "fan", view: "poster" })
    ).toBe("ancestors of Anna Lindner – fan · card – poster – M – Urahn");
    // Stems are about everyone: no person is named.
    expect(title({ id: ids.anna, kind: "stems", view: "poster" })).toBe(
      "stems – poster – M – Urahn"
    );
    expect(title({ id: ids.anna, step: "register", view: "poster" })).toBe(
      "title – poster – M – Urahn"
    );
  });

  test("a record that is gone leaves its register's name", async () => {
    const { snapshot } = await tree();
    expect(
      documentTitle({ id: "gone", view: "person" }, snapshot, "M", translate)
    ).toBe("persons – M – Urahn");
  });

  test("the settings belong to the app, not to the project", async () => {
    const { snapshot } = await tree();
    expect(
      documentTitle({ view: "settings" }, snapshot, "Meine Familie", translate)
    ).toBe("settings – Urahn");
  });

  test("a window leaves out the app's name", async () => {
    const { ids, snapshot } = await tree();
    expect(
      windowTitle({ id: ids.anna, view: "person" }, snapshot, "M", translate)
    ).toBe("Anna Lindner – M");
  });
});
