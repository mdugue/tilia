import { describe, expect, test } from "bun:test";

import { importGedcom } from "../../gedcom";
import { places } from "../../schema";
import { targetKey } from "../../snapshot";
import type { TreeSnapshot } from "../../snapshot";
import { updateEvent } from "../../store/commands";
import { openTreeStore } from "../../store/store";
import type { TreeStore } from "../../store/store";
import { createBunSqliteTestAdapter } from "../../testing";
import type { Conflict, ConflictWords } from "../conflicts";
import { readIncoming } from "../incoming";
import { pairPersons } from "../match";
import { planMerge, writeMerge } from "../plan";

const NOW = 1_700_000_000_000;

const fileWith = (body: string): Uint8Array =>
  new TextEncoder().encode(`0 HEAD\n1 GEDC\n2 VERS 5.5.1\n${body}0 TRLR\n`);

const treeWith = async (body: string): Promise<TreeStore> => {
  const store = await openTreeStore(createBunSqliteTestAdapter(), {
    name: "Test",
    now: () => NOW,
  });
  await importGedcom({ store }, fileWith(body));
  return store;
};

/** "author: Meier", as the page would say it. */
const words: ConflictWords = (conflict, side, trees) => {
  if (conflict.kind === "relation") {
    const [name] = trees.here.namesByPerson.get(conflict.parentId) ?? [];
    return `${name?.given}: ${side === "here" ? conflict.here : conflict.theirs}`;
  }
  if ("theirs" in conflict) {
    return `${conflict.kind}: ${side === "here" ? conflict.here : conflict.theirs}`;
  }
  const tree = trees[side];
  const id = side === "here" ? conflict.hereId : conflict.incomingId;
  const row = {
    ...tree.sources.get(id),
    ...tree.places.get(id),
  };
  return `${conflict.field}: ${String(Reflect.get(row, conflict.field))}`;
};

const nameOf = (conflict: Conflict): string =>
  "field" in conflict ? conflict.field : conflict.kind;

/** Merges a file; `take` names the conflicts the file's value holds in. */
const merge = async (store: TreeStore, body: string, take: string[] = []) => {
  const here = await store.snapshot();
  const incoming = await readIncoming(null, fileWith(body), { now: NOW });
  const options = {
    conflictWords: words,
    fileSource: null,
    pairs: pairPersons(here, incoming.snapshot),
  };
  const asked = planMerge(here, incoming, options).conflicts;
  const plan = planMerge(here, incoming, {
    ...options,
    take: new Set(
      asked
        .filter((conflict) => take.includes(nameOf(conflict)))
        .map(({ key }) => key)
    ),
  });
  await store.write((tx) => {
    writeMerge(tx, plan);
  });
  return { after: await store.snapshot(), asked: asked.map(nameOf), plan };
};

const further = (snapshot: TreeSnapshot): string[] =>
  [...snapshot.placeNamesByPlace.values()].flat().map(({ name }) => name);

const notesIn = (snapshot: TreeSnapshot): string[] =>
  [...snapshot.notes.values()].map(({ body }) => body).toSorted();

const FAMILY = `0 @I1@ INDI
1 NAME Karl /Kern/
1 SEX M
1 BIRT
2 DATE 1 JAN 1850
0 @I2@ INDI
1 NAME Anna /Lang/
1 SEX F
1 BIRT
2 DATE 1851
0 @I3@ INDI
1 NAME Emil /Kern/
1 BIRT
2 DATE 1880
1 FAMC @F1@
2 PEDI adopted
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 CHIL @I3@
1 _STAT Unmarried
`;

const SOURCE = `0 @S1@ SOUR
1 _UID 0190C0DE00007000800000000000000001
1 TITL Kirchenbuch
1 AUTH Pfarrer Meier
1 TEXT Karl, getauft 1850
1 NOTE Schwer lesbar
1 REPO @R1@
2 CALN KB 7
0 @R1@ REPO
1 NAME Archiv A
`;

const bornIn = (place: string, map = "N48.5"): string =>
  `0 @I1@ INDI
1 NAME Karl /Kern/
1 BIRT
2 DATE 1 JAN 1850
2 PLAC ${place}
3 _GOV KIREIMJN48
3 MAP
4 LATI ${map}
4 LONG E9.5
`;

describe("what only one side can have is asked about", () => {
  test("a tie, a kind of union: as here, with a note of the other", async () => {
    const store = await treeWith(FAMILY);
    const other = FAMILY.replace("adopted", "foster").replace(
      "1 _STAT Unmarried",
      "1 _STAT Civil"
    );
    const { after, asked } = await merge(store, other);
    expect(asked.toSorted()).toEqual(["relation", "relation", "union"]);
    const [family] = after.families.values();
    expect(family?.type).toBe("unmarried");
    const [link] = after.childrenByFamily.get(family?.id ?? "") ?? [];
    expect(link?.relationToPartner1).toBe("adopted");
    expect(notesIn(after)).toEqual([
      "Anna: foster",
      "Karl: foster",
      "union: civil_union",
    ]);
    expect(
      after.notesByTarget.get(targetKey("family", family?.id ?? ""))
    ).toHaveLength(1);

    // Once decided it is not asked about again.
    const again = await merge(store, other);
    expect(again.asked).toEqual([]);
    expect(again.after.notes.size).toBe(3);
  });

  test("the file's version holds where the user says so", async () => {
    const store = await treeWith(FAMILY);
    const { after } = await merge(store, FAMILY.replace("adopted", "foster"), [
      "relation",
    ]);
    const [[link] = []] = after.childrenByFamily.values();
    expect([link?.relationToPartner1, link?.relationToPartner2]).toEqual([
      "foster",
      "foster",
    ]);
    expect(notesIn(after)).toEqual(["Anna: adopted", "Karl: adopted"]);
  });

  test("a file that says nothing of a tie asks nothing", async () => {
    const store = await treeWith(FAMILY);
    const { asked } = await merge(
      store,
      FAMILY.replace("2 PEDI adopted\n", "").replace("1 _STAT Unmarried\n", "")
    );
    expect(asked).toEqual([]);
  });

  test("the fields of a source, the other value stands in its note", async () => {
    const store = await treeWith(SOURCE);
    const other = SOURCE.replace("Pfarrer Meier", "Pfarrer Schulz")
      .replace("getauft 1850", "getauft 1851")
      .replace("Schwer lesbar", "Mikrofilm");
    const { after, asked, plan } = await merge(store, other, ["text"]);
    expect(asked).toEqual(["author", "text"]);
    const [source] = after.sources.values();
    expect(source).toMatchObject({
      author: "Pfarrer Meier",
      note: "Schwer lesbar\n\nMikrofilm\n\nauthor: Pfarrer Schulz\n\ntext: Karl, getauft 1850",
      text: "Karl, getauft 1851",
    });
    expect([...plan.recordsChanged]).toEqual([source?.id ?? ""]);
    const again = await merge(store, other);
    expect(again.asked).toEqual([]);
    expect(again.plan.recordsChanged.size).toBe(0);
  });

  test("a text that goes on is taken, an archive with its shelf mark", async () => {
    const store = await treeWith(SOURCE);
    const { after, asked } = await merge(
      store,
      SOURCE.replace("getauft 1850", "getauft 1850 in Kirchheim")
        .replace("KB 7", "3/12")
        .replace("Archiv A", "Archiv B"),
      ["repository"]
    );
    expect(asked).toEqual(["repository"]);
    const [source] = after.sources.values();
    expect(source).toMatchObject({
      callNumber: "3/12",
      text: "Karl, getauft 1850 in Kirchheim",
    });
    expect(after.repositories.get(source?.repositoryId ?? "")?.name).toBe(
      "Archiv B"
    );
  });

  test("another name of a place stays as a further one", async () => {
    const store = await treeWith(bornIn("Kirchheim"));
    const { after, asked } = await merge(store, bornIn("Kircheim", "N48.501"));
    // Two maps a few steps apart mean the same spot.
    expect(asked).toEqual(["name"]);
    const [place] = after.places.values();
    expect(place?.name).toBe("Kirchheim");
    expect(further(after)).toEqual(["Kircheim"]);

    const taken = await merge(store, bornIn("Kirchham", "N50"), ["name"]);
    expect(taken.asked).toEqual(["name", "position"]);
    expect([...taken.after.places.values()][0]).toMatchObject({
      lat: 48.5,
      name: "Kirchham",
    });
    expect(further(taken.after)).toEqual(["Kircheim", "Kirchheim"]);
  });

  test("a place is not put into itself", async () => {
    const store = await treeWith(bornIn("Kirchheim, Hessen"));
    const { events, places: known } = await store.snapshot();
    const [event] = events.values();
    const inner = known.get(event?.placeId ?? "");
    const outer = known.get(inner?.parentId ?? "");
    await store.write((tx) => {
      tx.update(places, inner?.id ?? "", { parentId: null });
      tx.update(places, outer?.id ?? "", { parentId: inner?.id });
      updateEvent(tx, event?.id ?? "", { placeId: inner?.id });
    });
    const { after, asked } = await merge(store, bornIn("Kirchheim, Hessen"));
    expect(asked).toEqual([]);
    expect(after.places.get(inner?.id ?? "")?.parentId).toBeNull();
  });
});
