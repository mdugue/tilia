import { describe, expect, test } from "bun:test";

import { createDemoTree } from "../../demo";
import { displayName } from "../../snapshot";
import type { TreeSnapshot } from "../../snapshot";
import { openTreeStore } from "../../store";
import { createBunSqliteTestAdapter } from "../../testing";
import { planAncestorBook } from "../plan";
import { createVariety, nextWording, tellLife } from "../story";

const loadDemo = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  const result = await createDemoTree(store);
  return { result, snapshot: await store.snapshot() };
};

const text = (snapshot: TreeSnapshot, id: string, locale: "de" | "en") =>
  tellLife(snapshot, id, { locale })
    .paragraphs.map((paragraph) => paragraph.map((s) => s.text).join(" "))
    .join("\n");

describe("life stories", () => {
  test("tell a demo life in German and English from its facts", async () => {
    const { result, snapshot } = await loadDemo();
    const plan = planAncestorBook(snapshot, result.homePersonId, 6);
    const ancestor = plan.chapters[3]?.entries.find((entry) => !entry.living);
    expect(ancestor).toBeDefined();
    const id = ancestor?.personId ?? "";
    const name = displayName(snapshot, id);
    const german = text(snapshot, id, "de");
    const english = text(snapshot, id, "en");
    expect(german).toContain(name);
    expect(english).toContain(name);
    expect(german).not.toContain("undefined");
    expect(english).not.toContain("null");
  });

  test("two neighbours never open with the same wording", async () => {
    const { result, snapshot } = await loadDemo();
    const plan = planAncestorBook(snapshot, result.homePersonId, 6);
    const variety = createVariety();
    const openings = plan.chapters
      .flatMap((chapter) => chapter.entries)
      .filter((entry) => !(entry.living || entry.seeNumber))
      .map((entry) => {
        const story = tellLife(snapshot, entry.personId, {
          locale: "de",
          numberOf: plan.numberOf,
          variety,
        });
        const first = story.paragraphs[0]?.[0]?.text ?? "";
        return first
          .replace(displayName(snapshot, entry.personId), "")
          .slice(0, 12);
      })
      .filter((opening) => opening !== "");
    for (let index = 1; index < openings.length; index += 1) {
      expect(openings[index]).not.toBe(openings[index - 1]);
    }
  });

  test("an ancestor book numbers persons by Kekulé", async () => {
    const { result, snapshot } = await loadDemo();
    const plan = planAncestorBook(snapshot, result.homePersonId, 4);
    expect(plan.chapters[0]?.entries[0]?.number).toBe(1);
    expect(plan.numberOf(result.homePersonId)).toBe(1);
    const numbers = plan.chapters.flatMap((c) =>
      c.entries.map((e) => e.number)
    );
    expect(Math.max(...numbers)).toBeLessThan(16);
  });

  test("the reader can reword, leave out and write a paragraph", async () => {
    const { result, snapshot } = await loadDemo();
    const plan = planAncestorBook(snapshot, result.homePersonId, 6);
    const id =
      plan.chapters[3]?.entries.find((entry) => !entry.living)?.personId ?? "";
    const story = tellLife(snapshot, id, { locale: "de" });
    const reworded = story.paragraphs
      .flat()
      .find((told) => (told.choices?.length ?? 0) > 0);
    expect(reworded?.key).toBeDefined();
    const picks = nextWording(reworded?.choices) ?? {};
    const again = tellLife(snapshot, id, {
      adjustments: {
        hidden: [story.paragraphs[0]?.[0]?.key ?? ""],
        own: { end: "Sie ruht in Dresden." },
        picks,
      },
      locale: "de",
    });
    const sentences = again.paragraphs.flat();
    expect(sentences.find((told) => told.key === reworded?.key)?.text).not.toBe(
      reworded?.text
    );
    expect(again.paragraphs[0]?.[0]?.hidden).toBe(true);
    const end = again.paragraphs[again.parts.indexOf("end")];
    expect(end?.[0]).toMatchObject({ own: true, text: "Sie ruht in Dresden." });
  });

  test("the next wording counts the choices up, last one first", () => {
    const choices = [
      { count: 2, index: 0, key: "parents" },
      { count: 3, index: 2, key: "birth" },
    ];
    expect(nextWording(choices)).toEqual({ birth: 0, parents: 1 });
    expect(nextWording([])).toBeNull();
  });
});
