import { describe, expect, test } from "bun:test";

import {
  addCitation,
  createDemoTree,
  openTreeStore,
  targetKey,
} from "@urahn/core";
import type {
  MediaItem,
  MediaLink,
  SourceType,
  TreeSnapshot,
} from "@urahn/core";
import { createBunSqliteTestAdapter } from "@urahn/core/testing";

import {
  applyFilters,
  EMPTY_VALUE,
  valueIs,
} from "../../../components/filters/model";
import { i18n, initI18n } from "../../../i18n";
import { RANK, searchEntries } from "../../../lib/search";
import { citationIndex, findCitations, sortCitations } from "../citation-list";
import type { CitationOrder } from "../citation-list";
import { sourceFilterFields } from "../filters";
import {
  citationsInPageOrder,
  defaultSourceOrder,
  flattenGroups,
  groupSources,
  listRepositories,
  sourceEntries,
  sourceOrder,
} from "../grouping";
import type { SourceGroupHead } from "../grouping";
import { describeRecord, eventPersonIds } from "../record-ref";
import type { RecordWording } from "../record-ref";
import { buildSourceSearchIndex } from "../search";

const loadDemo = async () => {
  const store = await openTreeStore(createBunSqliteTestAdapter());
  await createDemoTree(store);
  return { snapshot: await store.snapshot(), store };
};

const sourceId = (snapshot: TreeSnapshot, title: string): string => {
  for (const source of snapshot.sources.values()) {
    if (source.title.startsWith(title)) {
      return source.id;
    }
  }
  throw new Error(`No source titled ${title}`);
};

const ALL = { search: null, type: "all" } as const;

await initI18n("de");
const t = i18n.getFixedT("de", "sources");

/** The register as it shows the sources: searched, filtered, grouped. */
const grouped = (
  snapshot: TreeSnapshot,
  {
    search,
    type,
  }: { search: ReturnType<typeof searchFor>; type: SourceType | "all" }
) =>
  groupSources(
    snapshot,
    applyFilters(
      sourceEntries(snapshot).filter(
        (entry) => !search || search.finds.has(entry.id)
      ),
      sourceFilterFields(t, snapshot.repositories),
      type === "all" ? [] : valueIs("type", type)
    ),
    { search }
  );

const archiveIn = (head: SourceGroupHead | undefined) =>
  head?.by === "repository" ? head.repository : undefined;

/** What the register's search finds for a text. */
const searchFor = (snapshot: TreeSnapshot, query: string) =>
  searchEntries(buildSourceSearchIndex(snapshot), query);

describe("groupSources", () => {
  test("groups by archive, the unassigned sources last", async () => {
    const { snapshot } = await loadDemo();
    const groups = grouped(snapshot, ALL);
    expect(groups.map((group) => archiveIn(group.head)?.name ?? null)).toEqual([
      "Archiwum Państwowe we Wrocławiu",
      "Pfarrarchiv Lindenthal",
      "Sächsisches Staatsarchiv, Hauptstaatsarchiv Dresden",
      null,
    ]);
    expect(groups.map((group) => group.sources.length)).toEqual([1, 3, 1, 3]);
    expect(groups[1]?.sources.map((entry) => entry.source.title)).toEqual([
      "Kirchenbuch Lindenthal, Bestattungen 1740–1830",
      "Kirchenbuch Lindenthal, Taufen 1720–1790",
      "Kirchenbuch Lindenthal, Trauungen 1700–1800",
    ]);
  });

  test("counts the citations of each source", async () => {
    const { snapshot } = await loadDemo();
    const entries = grouped(snapshot, ALL).flatMap((group) => group.sources);
    for (const entry of entries) {
      expect(entry.citationCount).toBe(
        snapshot.citationsBySource.get(entry.source.id)?.length ?? 0
      );
    }
    expect(
      entries.find((entry) => entry.source.title.includes("Taufen"))
        ?.citationCount
    ).toBe(3);
  });

  test("filters by type and by text, dropping empty groups", async () => {
    const { snapshot } = await loadDemo();
    const churchBooks = grouped(snapshot, {
      search: null,
      type: "church_book",
    });
    expect(churchBooks).toHaveLength(1);
    expect(churchBooks[0]?.sources).toHaveLength(3);

    const titles = (query: string, type: SourceType | "all" = "all") =>
      grouped(snapshot, { search: searchFor(snapshot, query), type })
        .flatMap((group) => group.sources)
        .map((entry) => entry.source.title);
    // The shelf mark is in the row; a "5" in a finding ranks after it.
    expect(titles("kb 5")[0]).toBe(
      "Kirchenbuch Lindenthal, Trauungen 1700–1800"
    );
    expect(titles("BESTATTUNGEN")).toHaveLength(1);
    expect(titles("bibel", "church_book")).toEqual([]);
  });

  test("is searched beyond what a row shows, and says where", async () => {
    const { snapshot } = await loadDemo();
    const bible = sourceId(snapshot, "Familienbibel");
    const baptisms = sourceId(snapshot, "Kirchenbuch Lindenthal, Taufen");

    // The archive stands in the head of the group: nothing to add.
    const byArchive = searchFor(snapshot, "pfarrarchiv")?.finds;
    expect(byArchive?.size).toBe(3);
    expect(byArchive?.get(baptisms)?.text).toBeNull();

    const byShortTitle = searchFor(snapshot, "KB Lindenthal Tf")?.finds;
    expect(byShortTitle?.get(baptisms)).toMatchObject({
      rank: RANK.nameStart,
      text: { origin: "abbreviation", text: "KB Lindenthal Tf" },
    });

    const byNote = searchFor(snapshot, "besitz")?.finds;
    expect([...(byNote?.keys() ?? [])]).toEqual([bible]);
    expect(byNote?.get(bible)?.text?.origin).toBe("note");

    // The wording of a finding leads to the source it was read in.
    const byWording = searchFor(snapshot, "huffschmidts")?.finds;
    expect([...(byWording?.keys() ?? [])]).toEqual([baptisms]);
    expect(byWording?.get(baptisms)).toMatchObject({
      rank: RANK.remarkWhole,
      text: { origin: "citation" },
    });
  });

  test("puts the better hit first within an archive", async () => {
    const { snapshot } = await loadDemo();
    // "Taufen" is a title; the burials only mention a baptism in a finding.
    const search = searchFor(snapshot, "lindners");
    const [archive] = grouped(snapshot, { search, type: "all" });
    const ranks = (archive?.sources ?? []).map(
      (entry) => search?.finds.get(entry.source.id)?.rank
    );
    expect(ranks.length).toBeGreaterThan(0);
    expect(ranks).toEqual(ranks.toSorted((a, b) => (a ?? 0) - (b ?? 0)));
  });

  test("flattens groups into headers followed by their sources", async () => {
    const { snapshot } = await loadDemo();
    const items = flattenGroups(grouped(snapshot, ALL));
    expect(items.map((item) => item.kind).join(" ")).toBe(
      "group source group source source source group source group source source source"
    );
    expect(new Set(items.map((item) => item.key)).size).toBe(items.length);
    const [first] = items;
    expect(first?.kind === "group" ? first.count : -1).toBe(1);
  });

  test("says a kind every source of a group shares once, at its head", async () => {
    const { snapshot } = await loadDemo();
    const items = flattenGroups(grouped(snapshot, ALL));
    let head: (typeof items)[number] | undefined;
    for (const item of items) {
      if (item.kind === "group") {
        head = item;
        const sources = items.filter(
          (other) =>
            other.kind === "source" &&
            (other.entry.source.repositoryId ?? "") ===
              (archiveIn(item.head)?.id ?? "")
        );
        const kinds = new Set(
          sources.map((other) =>
            other.kind === "source" ? other.entry.source.type : null
          )
        );
        const shared = sources.length > 1 && kinds.size === 1;
        expect(item.sharedType !== null).toBe(shared);
      } else {
        expect(item.typeAtHead).toBe(
          head?.kind === "group" && head.sharedType !== null
        );
      }
    }
  });

  test("treats a dangling archive reference as unassigned", async () => {
    const { snapshot, store } = await loadDemo();
    const [repository] = snapshot.repositories.values();
    if (!repository) {
      throw new Error("demo has no repository");
    }
    // Soft-delete only the archive row, leaving its sources pointing at it.
    await store.write((tx) => {
      tx.raw({
        params: [tx.now, repository.id],
        sql: "UPDATE repositories SET deleted_at = ? WHERE id = ?",
      });
    });
    const groups = grouped(await store.snapshot(), ALL);
    expect(
      groups.every((group) => archiveIn(group.head)?.id !== repository.id)
    ).toBe(true);
    expect(archiveIn(groups.at(-1)?.head)).toBeNull();
    expect(groups.reduce((sum, group) => sum + group.sources.length, 0)).toBe(
      8
    );
  });
});

describe("what a source holds", () => {
  test("names whom its citations speak of, each once, and their years", async () => {
    const { snapshot } = await loadDemo();
    const entryOf = (title: string) => {
      const id = sourceId(snapshot, title);
      return sourceEntries(snapshot).find((entry) => entry.id === id);
    };
    const weddings = entryOf("Kirchenbuch Lindenthal, Trauungen");
    // Three weddings, so both partners of each.
    expect(weddings?.personIds).toHaveLength(6);
    expect(entryOf("Kirchenbuch Lindenthal, Taufen")?.years).toEqual({
      from: 1730,
      to: 1760,
    });
    expect(entryOf("Familienbibel")?.years).toBeNull();
  });

  test("a source is found by a person it speaks of", async () => {
    const { snapshot } = await loadDemo();
    const found = searchFor(snapshot, "Kurt Paul Wolf")?.finds;
    expect([...(found?.keys() ?? [])]).toEqual([
      sourceId(snapshot, "Standesamt Breslau"),
    ]);
  });

  test("the register is divided and sorted as asked", async () => {
    const { snapshot } = await loadDemo();
    const entries = sourceEntries(snapshot);
    const byType = groupSources(snapshot, entries, {
      view: { grouping: "type", sort: "citations" },
    });
    expect(byType.map((group) => group.head.by)).toEqual(
      byType.map(() => "type")
    );
    const flat = flattenGroups(
      groupSources(snapshot, entries, {
        view: { grouping: "none", sort: "years" },
      })
    );
    // One list without a head; what has no year stands at its end.
    expect(flat.map((item) => item.kind)).toEqual(
      entries.map(() => "source" as const)
    );
    const from = flat.map((item) =>
      item.kind === "source" ? (item.entry.years?.from ?? 9999) : 0
    );
    expect(from).toEqual(from.toSorted((a, b) => a - b));
  });
});

const pagesFound = async (query: string, order: CitationOrder) => {
  const { snapshot } = await loadDemo();
  const id = sourceId(snapshot, "Kirchenbuch Lindenthal, Taufen");
  const citations = citationsInPageOrder(snapshot, id);
  return findCitations(
    sortCitations(snapshot, citations, order, "de"),
    citationIndex(snapshot, citations, "de"),
    query
  ).map((citation) => citation.page);
};

describe("findCitations", () => {
  test("searches person, wording and date", async () => {
    expect(await pagesFound("richter rosina", "page")).toEqual([
      "S. 118, Nr. 21",
    ]);
    expect(await pagesFound("huffschmidts", "page")).toEqual(["S. 31, Nr. 4"]);
    expect(await pagesFound("märz 1758", "page")).toEqual(["S. 112, Nr. 9"]);
    expect(await pagesFound("niemand", "page")).toEqual([]);
  });

  test("sorts by person, by surname", async () => {
    expect(await pagesFound("", "person")).toEqual([
      "S. 31, Nr. 4",
      "S. 112, Nr. 9",
      "S. 118, Nr. 21",
    ]);
  });
});

describe("citationsInPageOrder", () => {
  test("orders pages numerically", async () => {
    const { snapshot } = await loadDemo();
    const id = sourceId(snapshot, "Kirchenbuch Lindenthal, Taufen");
    expect(
      citationsInPageOrder(snapshot, id).map((citation) => citation.page)
    ).toEqual(["S. 31, Nr. 4", "S. 112, Nr. 9", "S. 118, Nr. 21"]);
  });

  test("puts citations without a page last", async () => {
    const { snapshot, store } = await loadDemo();
    const id = sourceId(snapshot, "Familienbibel");
    await store.write((tx) => {
      addCitation(tx, { sourceId: id });
    });
    const pages = citationsInPageOrder(await store.snapshot(), id).map(
      (citation) => citation.page
    );
    expect(pages).toEqual(["Vorsatzblatt", null]);
    expect(citationsInPageOrder(snapshot, "missing")).toEqual([]);
  });
});

describe("defaultSourceOrder", () => {
  test("is the order the register begins with", async () => {
    const { snapshot } = await loadDemo();
    expect(defaultSourceOrder(snapshot, "de")).toEqual(
      sourceOrder(
        flattenGroups(
          groupSources(snapshot, sourceEntries(snapshot), { locale: "de" })
        )
      )
    );
  });
});

describe("listRepositories", () => {
  test("lists archives by name with their source counts", async () => {
    const { snapshot } = await loadDemo();
    expect(
      listRepositories(snapshot).map((entry) => [
        entry.repository.name,
        entry.sourceCount,
      ])
    ).toEqual([
      ["Archiwum Państwowe we Wrocławiu", 1],
      ["Pfarrarchiv Lindenthal", 3],
      ["Sächsisches Staatsarchiv, Hauptstaatsarchiv Dresden", 1],
    ]);
  });
});

const wordingFor = (snapshot: TreeSnapshot): RecordWording => ({
  eventOf: (title, who) => `${title} von ${who}`,
  parentsOf: (who) => `Eltern von ${who}`,
  eventTitle: (event) => event.type,
  kind: (kind) => `<${kind}>`,
  person: (personId) => {
    const [name] = snapshot.namesByPerson.get(personId) ?? [];
    return [name?.given, name?.surname].filter(Boolean).join(" ");
  },
});

describe("describeRecord", () => {
  test("labels the records a citation supports", async () => {
    const { snapshot } = await loadDemo();
    const wording = wordingFor(snapshot);
    const id = sourceId(snapshot, "Kirchenbuch Lindenthal, Taufen");
    const [first] = citationsInPageOrder(snapshot, id);
    const links = snapshot.citationLinksByCitation.get(first?.id ?? "") ?? [];
    const infos = links.map((link) =>
      describeRecord(
        snapshot,
        { id: link.targetId, kind: link.targetKind },
        wording
      )
    );
    expect(infos.map((info) => info.label).toSorted()).toEqual([
      "baptism von Johann Gottfried Lindner",
      "birth von Johann Gottfried Lindner",
    ]);
    expect(infos.every((info) => info.route?.view === "person")).toBe(true);
  });

  test("labels family events with both partners", async () => {
    const { snapshot } = await loadDemo();
    const wording = wordingFor(snapshot);
    const marriage = [...snapshot.events.values()].find(
      (event) => event.type === "marriage" && event.familyId
    );
    if (!marriage?.familyId) {
      throw new Error("demo has no marriage");
    }
    expect(eventPersonIds(snapshot, marriage)).toHaveLength(2);
    const info = describeRecord(
      snapshot,
      { id: marriage.id, kind: "event" },
      wording
    );
    expect(info.label).toMatch(/^marriage von .+ & .+$/u);
    expect(info.route).toEqual({ id: marriage.familyId, view: "families" });
    expect(
      describeRecord(
        snapshot,
        { id: marriage.familyId, kind: "family" },
        wording
      ).label
    ).toContain(" & ");
  });

  test("resolves persons, names, places and sources", async () => {
    const { snapshot } = await loadDemo();
    const wording = wordingFor(snapshot);
    const [person = ""] = snapshot.persons.keys();
    const [name] = snapshot.names.values();
    const place = [...snapshot.places.values()].find(
      (candidate) => candidate.name === "Lindenthal"
    );
    const source = sourceId(snapshot, "Familienbibel");
    if (!(name && place)) {
      throw new Error("demo data is incomplete");
    }
    expect(
      describeRecord(snapshot, { id: person, kind: "person" }, wording).route
    ).toEqual({ id: person, view: "person" });
    expect(
      describeRecord(snapshot, { id: name.id, kind: "name" }, wording).route
    ).toEqual({ id: name.personId, view: "person" });
    expect(
      describeRecord(snapshot, { id: place.id, kind: "place" }, wording).label
    ).toBe("Lindenthal, Amt Lindenthal");
    expect(
      describeRecord(snapshot, { id: source, kind: "source" }, wording)
    ).toMatchObject({
      exists: true,
      label: "Familienbibel Lindner",
      route: { id: source, view: "sources" },
    });
  });

  test("resolves citations, archives and child links", async () => {
    const { snapshot } = await loadDemo();
    const wording = wordingFor(snapshot);
    const [citation] = snapshot.citations.values();
    const [repository] = snapshot.repositories.values();
    const [childLink] = [...snapshot.childrenByFamily.values()].flat();
    if (!(citation?.page && repository && childLink)) {
      throw new Error("demo data is incomplete");
    }
    const cited = describeRecord(
      snapshot,
      { id: citation.id, kind: "citation" },
      wording
    );
    expect(cited.route).toEqual({ id: citation.sourceId, view: "sources" });
    expect(cited.label).toContain(citation.page);
    expect(
      describeRecord(
        snapshot,
        { id: repository.id, kind: "repository" },
        wording
      )
    ).toMatchObject({ label: repository.name, route: { view: "sources" } });
    expect(
      describeRecord(
        snapshot,
        { id: childLink.id, kind: "family_child" },
        wording
      ).route
    ).toEqual({ id: childLink.familyId, view: "families" });
  });

  test("falls back to the kind for records that are gone", async () => {
    const { snapshot } = await loadDemo();
    const wording = wordingFor(snapshot);
    for (const kind of ["person", "event", "media", "family_child"] as const) {
      expect(describeRecord(snapshot, { id: "gone", kind }, wording)).toEqual({
        exists: false,
        id: "gone",
        kind,
        label: `<${kind}>`,
        route: null,
      });
    }
  });
});

describe("the sources register's filters", () => {
  test("keeps an archive by its id and finds the sources without one", async () => {
    const { snapshot } = await loadDemo();
    const fields = sourceFilterFields(t, snapshot.repositories);
    const entries = sourceEntries(snapshot);
    const archive = listRepositories(snapshot)[0]?.repository;
    if (!archive) {
      throw new Error("The demo family has no archive");
    }
    const held = applyFilters(
      entries,
      fields,
      valueIs("repository", archive.id)
    );
    expect(held.length).toBeGreaterThan(0);
    expect(
      held.every((entry) => entry.source.repositoryId === archive.id)
    ).toBe(true);
    const loose = applyFilters(
      entries,
      fields,
      valueIs("repository", EMPTY_VALUE)
    );
    expect(loose.every((entry) => entry.source.repositoryId === null)).toBe(
      true
    );
    expect(loose.length).toBeGreaterThan(0);
  });

  test("the uncited view shows what nothing cites", async () => {
    const { snapshot } = await loadDemo();
    const uncited = applyFilters(
      sourceEntries(snapshot),
      sourceFilterFields(t, snapshot.repositories),
      [{ field: "cited", kind: "flag", value: false }]
    );
    expect(uncited.every((entry) => entry.citationCount === 0)).toBe(true);
  });
});

test("a scan that only a citation has stands for its source in the list", async () => {
  const { snapshot } = await loadDemo();
  const id = sourceId(snapshot, "Kirchenbuch Lindenthal, Taufen");
  const [citation] = citationsInPageOrder(snapshot, id);
  const row = {
    createdAt: 0,
    deletedAt: null,
    extensions: null,
    updatedAt: 0,
  };
  const item: MediaItem = {
    ...row,
    byteSize: 1,
    dateSortMax: null,
    dateSortMin: null,
    dateValue: null,
    derivativeKind: null,
    derivedFromId: null,
    description: null,
    fileExtension: "jpg",
    gedcomXref: null,
    height: 3,
    id: "scan",
    mimeType: "image/jpeg",
    originalName: null,
    sha256: "0",
    thumbnailDataUrl: "data:image/webp;base64,",
    title: null,
    transcription: null,
    transcriptionStatus: "manual",
    uid: null,
    width: 4,
  };
  const link: MediaLink = {
    ...row,
    caption: null,
    cropRect: null,
    id: "link",
    mediaId: item.id,
    sortOrder: 0,
    targetId: citation?.id ?? "",
    targetKind: "citation",
  };
  const withScan: TreeSnapshot = {
    ...snapshot,
    media: new Map([[item.id, item]]),
    mediaLinksByTarget: new Map([
      [targetKey("citation", link.targetId), [link]],
    ]),
  };
  const scanIn = (tree: TreeSnapshot) =>
    sourceEntries(tree).find((entry) => entry.id === id)?.scan ?? null;
  expect(scanIn({ ...withScan, mediaLinksByTarget: new Map() })).toBeNull();
  expect(scanIn(withScan)).toBe(item);
});
