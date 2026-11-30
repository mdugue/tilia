import { describe, expect, test } from "bun:test";

import { de } from "../locales/de";
import { en } from "../locales/en";

interface Tree {
  readonly [key: string]: string | Tree;
}

const PLURAL_SUFFIX = /_(?:zero|one|two|few|many|other)$/u;
const PLACEHOLDER = /\{\{\s*(?<name>\w+)\s*\}\}/gu;

/** Flattens to `namespace:path.to.key` → text. */
const flatten = (tree: Tree, prefix: string, out: Map<string, string>) => {
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      out.set(path, value);
    } else {
      flatten(value, path, out);
    }
  }
  return out;
};

const collect = (resources: Record<string, Tree>): Map<string, string> => {
  const out = new Map<string, string>();
  for (const [namespace, tree] of Object.entries(resources)) {
    for (const [path, text] of flatten(tree, "", new Map())) {
      out.set(`${namespace}:${path}`, text);
    }
  }
  return out;
};

const placeholders = (text: string): string[] =>
  [...text.matchAll(PLACEHOLDER)]
    .map((match) => match.groups?.name ?? "")
    .toSorted();

const base = (keys: Iterable<string>) =>
  new Set([...keys].map((key) => key.replace(PLURAL_SUFFIX, "")));

const german = collect(de);
const english = collect(en);

describe("locales", () => {
  test("German and English define exactly the same keys", () => {
    const missingInEnglish = [...base(german.keys())].filter(
      (key) => !base(english.keys()).has(key)
    );
    const missingInGerman = [...base(english.keys())].filter(
      (key) => !base(german.keys()).has(key)
    );
    expect(missingInEnglish).toEqual([]);
    expect(missingInGerman).toEqual([]);
  });

  test("no translation is empty", () => {
    const empty = [...german, ...english]
      .filter(([, text]) => text.trim() === "")
      .map(([key]) => key);
    expect(empty).toEqual([]);
  });

  test("both languages use the same placeholders", () => {
    const mismatched: string[] = [];
    for (const [key, text] of german) {
      const other = english.get(key);
      if (
        other !== undefined &&
        placeholders(text).join(",") !== placeholders(other).join(",")
      ) {
        mismatched.push(key);
      }
    }
    expect(mismatched).toEqual([]);
  });

  test("every namespace has content", () => {
    const emptyNamespaces = Object.entries(de)
      .filter(([, tree]) => Object.keys(tree).length === 0)
      .map(([namespace]) => namespace);
    expect(emptyNamespaces).toEqual([]);
  });
});
