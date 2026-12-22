import type { Locator, Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  combobox,
  dialog,
  linkStarting,
  pageTitle,
  question,
  region,
  textbox,
} from "./harness/query";
import {
  askToDelete,
  choose,
  discardChanges,
  expectChanges,
  expectNoChanges,
  expectPinchZooms,
  openEditPage,
  openRoute,
  pickFiles,
  pickPerson,
  pictureFile,
  saveRecord,
} from "./harness/steps";
import { t } from "./harness/text";

const BIBLE = "Familienbibel Lindner";
const BAPTISMS = "Kirchenbuch Lindenthal, Taufen 1720–1790";
const ARCHIVE = "Pfarrarchiv Lindenthal";
// Below Johann Gottlieb Lindner: the births and all statements of his line.
const BIRTHS = 29;
const LINE = 155;

const sourceRoute = (app: App, title = BIBLE): string =>
  `/sources/${app.demo.sourceId(title)}`;

const openPage = async (app: App, title = BIBLE): Promise<Page> =>
  await openRoute(app, sourceRoute(app, title), title);

const openEdit = async (app: App, title = BIBLE): Promise<Page> =>
  await openEditPage(app, sourceRoute(app, title), title);

/** A fact of a source on its read page: the definition after its term. */
const fact = (page: Page, term: string) =>
  region(page, t("sources:sections.facts"))
    .getByRole("term")
    .filter({ hasText: term })
    .locator("xpath=following-sibling::dd[1]");

const citations = (page: Page) => region(page, t("sources:citations.title"));

/** A citation of the source, named by where it is found. */
const citation = (page: Page, found: string) =>
  byRole(citations(page), "listitem", found);

e2e("every field of a source is saved", async (app) => {
  const page = await openEdit(app);
  await textbox(page, t("sources:fields.title")).fill(
    "Hausbibel der Familie Lindner"
  );
  await textbox(page, t("sources:fields.abbreviation")).fill("Hausbibel");
  await choose(
    combobox(page, t("sources:fields.type")),
    t("domain:sourceType.letter")
  );
  await textbox(page, t("sources:fields.author")).fill("Gottlieb Lindner");
  await textbox(page, t("sources:fields.publication")).fill("Leipzig 1780");
  await choose(combobox(page, t("sources:fields.repository")), ARCHIVE);
  await textbox(page, t("sources:fields.callNumber")).fill("HB 1");
  await textbox(page, t("sources:fields.text")).fill(
    "Einträge auf dem Vorsatzblatt."
  );
  await textbox(page, t("sources:fields.note")).fill("Einband beschädigt.");
  await expect(
    page.getByText(t("registers:record.changes", { count: 9 }))
  ).toBeVisible();
  await saveRecord(page, "Hausbibel der Familie Lindner");

  await app.reload();
  await expect(pageTitle(page, "Hausbibel der Familie Lindner")).toBeVisible();
  await expect(fact(page, t("sources:fields.type"))).toHaveText(
    t("domain:sourceType.letter")
  );
  await expect(fact(page, t("sources:fields.abbreviation"))).toHaveText(
    "Hausbibel"
  );
  await expect(fact(page, t("sources:fields.author"))).toHaveText(
    "Gottlieb Lindner"
  );
  await expect(fact(page, t("sources:fields.publication"))).toHaveText(
    "Leipzig 1780"
  );
  await expect(fact(page, t("sources:fields.repository"))).toContainText(
    ARCHIVE
  );
  await expect(fact(page, t("sources:fields.callNumber"))).toHaveText("HB 1");
  await expect(page.getByText("Einträge auf dem Vorsatzblatt.")).toBeVisible();
  await expect(
    region(page, t("registers:panels.notes")).getByText("Einband beschädigt.")
  ).toBeVisible();
});

e2e("a source without a title is not saved", async (app) => {
  const page = await openEdit(app);
  await textbox(page, t("sources:fields.title")).fill("");
  await button(page, t("registers:record.done")).click();
  await expect(page.getByText(t("sources:problems.title"))).toBeVisible();
  await expect(button(page, t("registers:record.done"))).toBeVisible();

  await button(page, t("registers:record.discard.confirm")).click();
  await discardChanges(page);
  await expect(button(page, t("registers:record.edit"))).toBeVisible();
  await expect(pageTitle(page, BIBLE)).toBeVisible();
});

// The browser has taken its step back before anybody is asked: the page
// takes it back and stays, with everything it holds.
e2e(
  "a source that cannot be saved stays when the browser goes back",
  async (app) => {
    const page = await openEdit(app);
    await textbox(page, t("sources:fields.title")).fill("");
    await textbox(page, t("sources:fields.callNumber")).fill("HB 7");
    await page.goBack();

    await expect(page.getByText(t("sources:problems.title"))).toBeVisible();
    await expect(button(page, t("registers:record.done"))).toBeVisible();
    await expect(textbox(page, t("sources:fields.callNumber"))).toHaveValue(
      "HB 7"
    );

    // The page is where it was for the app too: it is left as usual.
    await button(page, t("registers:record.discard.confirm")).click();
    await discardChanges(page);
    await expect(button(page, t("registers:record.edit"))).toBeVisible();
    await expect(pageTitle(page, BIBLE)).toBeVisible();
  }
);

e2e("a new archive is created while a source is edited", async (app) => {
  const page = await openEdit(app);
  await button(page, t("sources:repositories.new")).click();
  const creator = dialog(page, t("sources:repositories.new"));
  await textbox(creator, t("sources:repositories.fields.name")).fill(
    "Stadtarchiv Dresden"
  );
  await textbox(creator, t("sources:repositories.fields.address")).fill(
    "Elisabeth-Boer-Straße 1"
  );
  await textbox(creator, t("sources:repositories.fields.url")).fill(
    "https://example.org/archiv"
  );
  await button(creator, t("common:actions.apply")).click();
  await expect(combobox(page, t("sources:fields.repository"))).toHaveText(
    "Stadtarchiv Dresden"
  );
  await saveRecord(page, BIBLE);

  await app.reopen();
  await expect(fact(page, t("sources:fields.repository"))).toContainText(
    "Stadtarchiv Dresden"
  );
  await expect(
    fact(page, t("sources:repositories.fields.address"))
  ).toContainText("Elisabeth-Boer-Straße 1");
});

e2e("an archive is renamed for all its sources", async (app) => {
  const page = await openEdit(app, BAPTISMS);
  await button(page, t("sources:repositories.edit")).click();
  const editor = dialog(page, t("sources:repositories.edit"));
  await textbox(editor, t("sources:repositories.fields.name")).fill(
    "Ephoralarchiv Lindenthal"
  );
  await button(editor, t("common:actions.apply")).click();
  await expect(editor).toBeHidden();
  await saveRecord(page, BAPTISMS);

  await openRoute(app, "/sources", t("shell:nav.sources"));
  // The archive's row is its name and the number of its sources.
  await expect(
    page.getByRole("listitem").filter({ hasText: "Ephoralarchiv Lindenthal" })
  ).toContainText(t("sources:list.count", { count: 3 }));
  await expect(page.getByText(ARCHIVE)).toHaveCount(0);
});

e2e("an archive is deleted and its sources stay", async (app) => {
  const page = await openEdit(app, BAPTISMS);
  await button(page, t("sources:repositories.edit")).click();
  const editor = dialog(page, t("sources:repositories.edit"));
  await button(editor, t("common:actions.delete")).click();
  const asked = question(
    page,
    t("sources:repositories.delete.title", { name: ARCHIVE })
  );
  await expect(asked).toContainText(
    t("sources:repositories.delete.description", { count: 3 })
  );
  await button(asked, t("common:actions.delete")).click();
  await expect(combobox(page, t("sources:fields.repository"))).toHaveText(
    t("sources:fields.noRepository")
  );
  await saveRecord(page, BAPTISMS);

  await openRoute(app, "/sources", t("shell:nav.sources"));
  await expect(linkStarting(page, BAPTISMS)).toBeVisible();
  await expect(page.getByText(ARCHIVE)).toHaveCount(0);
});

e2e("a citation is added on the page of its source", async (app) => {
  const page = await openEdit(app);
  await button(citations(page), t("sources:citations.add")).click();
  const added = citation(page, t("sources:citations.noPage"));
  await textbox(added, t("persons:citationEditor.page")).fill("Rückseite");
  const row = citation(page, "Rückseite");
  await textbox(row, t("persons:citationEditor.date")).fill("1791");
  await button(row, t("sources:citations.more")).click();
  await textbox(row, t("persons:citationEditor.url")).fill(
    "https://example.org/bibel"
  );
  await textbox(row, t("persons:citationEditor.note")).fill("Schwer lesbar.");
  await saveRecord(page, BIBLE);

  await app.reopen();
  await expect(citation(page, "Rückseite")).toContainText("1791");
  await expect(citation(page, "Rückseite")).toContainText("Schwer lesbar.");
  await expect(
    citation(page, "Rückseite").getByRole("link", {
      name: "https://example.org/bibel",
    })
  ).toBeVisible();
});

e2e("a citation is changed and loses one of its links", async (app) => {
  const page = await openEdit(app);
  const row = citation(page, "Vorsatzblatt");
  await byRole(
    byRole(row, "radiogroup", t("persons:evidence.sourceKind")),
    "radio",
    t("domain:sourceKind.authored")
  ).click();
  await button(row, t("sources:citations.more")).click();
  await byRole(
    byRole(row, "radiogroup", t("persons:citationEditor.transcriptionStatus")),
    "radio",
    t("domain:transcriptionStatus.verified")
  ).click();
  await textbox(row, t("persons:citationEditor.transcription")).fill(
    "Anno 1788 den 7. Julii"
  );
  await button(
    row,
    t("sources:citations.unlink", { name: "Carl August Lindner" })
  ).click();
  await textbox(row, t("persons:citationEditor.page")).fill(
    "Vorsatzblatt, recto"
  );
  await saveRecord(page, BIBLE);

  await app.reopen();
  const stored = citation(page, "Vorsatzblatt, recto");
  await expect(stored.getByRole("link")).toHaveText([
    /August Wilhelm Lindner$/u,
    /Friederike Wilhelmine Lindner$/u,
  ]);
  await expect(stored).toContainText(t("domain:sourceKind.authored"));
  await expect(stored).toContainText("Anno 1788 den 7. Julii");
  await expect(stored).toContainText(t("domain:transcriptionStatus.verified"));
});

e2e("a removed citation can be brought back before saving", async (app) => {
  const page = await openEdit(app);
  await button(
    citation(page, "Vorsatzblatt"),
    t("persons:evidence.remove", { name: "Vorsatzblatt" })
  ).click();
  await expect(
    page.getByText(t("registers:record.changes", { count: 1 }))
  ).toBeVisible();
  await button(citations(page), t("registers:record.restore")).click();
  await expect(page.getByText(t("registers:record.noChanges"))).toBeVisible();
  await expect(
    textbox(citation(page, "Vorsatzblatt"), t("persons:citationEditor.page"))
  ).toHaveValue("Vorsatzblatt");
});

e2e("a citation is deleted", async (app) => {
  const page = await openEdit(app);
  await button(
    citation(page, "Vorsatzblatt"),
    t("persons:evidence.remove", { name: "Vorsatzblatt" })
  ).click();
  await saveRecord(page, BIBLE);

  await app.reopen();
  await expect(fact(page, t("sources:fields.type"))).toBeVisible();
  await expect(page.getByText("Vorsatzblatt")).toHaveCount(0);
});

e2e("a note on a source is added", async (app) => {
  const page = await openEdit(app);
  const notes = region(page, t("registers:panels.notes"));
  await textbox(notes, t("persons:panels.notes.new")).fill(
    "Digitalisat anfragen."
  );
  await saveRecord(page, BIBLE);

  await app.reopen();
  await expect(notes.getByText("Digitalisat anfragen.")).toBeVisible();
});

e2e(
  "a new source is created in an archive",
  { route: "/sources" },
  async (app) => {
    const { page } = app;
    await button(page, t("sources:new.action")).click();
    const creator = dialog(page, t("sources:new.title"));
    await textbox(creator, t("sources:fields.title")).fill(
      "Gerichtsbuch Lindenthal 1700–1750"
    );
    await choose(
      combobox(creator, t("sources:fields.type")),
      t("domain:sourceType.other")
    );
    await choose(combobox(creator, t("sources:fields.repository")), ARCHIVE);
    await button(creator, t("common:actions.create")).click();

    await expect(
      pageTitle(page, "Gerichtsbuch Lindenthal 1700–1750")
    ).toBeVisible();
    await app.reopen();
    await expect(
      pageTitle(page, "Gerichtsbuch Lindenthal 1700–1750")
    ).toBeVisible();
    await expect(fact(page, t("sources:fields.repository"))).toContainText(
      ARCHIVE
    );
  }
);

e2e("a source is deleted with its citations", async (app) => {
  const page = await openPage(app);
  await askToDelete(page);
  const asked = question(page, t("sources:delete.title", { title: BIBLE }));
  await expect(asked).toContainText(
    t("sources:delete.description", { count: 1 })
  );
  await button(asked, t("common:actions.delete")).click();
  await expect(pageTitle(page, BIBLE)).toBeHidden();

  await app.goto(sourceRoute(app));
  await expect(pageTitle(page, t("registers:record.missing"))).toBeVisible();
  await app.goto("/sources");
  await expect(
    page.getByText(t("sources:subtitle", { citations: 12, sources: 7 }))
  ).toBeVisible();
});

e2e("what was changed on one source does not go to the next", async (app) => {
  const page = await openEdit(app);
  await button(
    citation(page, "Vorsatzblatt"),
    t("persons:evidence.remove", { name: "Vorsatzblatt" })
  ).click();
  await expectChanges(page, 1);

  // By the address, as the browser's history does it: no link asks first.
  await app.goto(`${sourceRoute(app, BAPTISMS)}/edit`);
  await expect(pageTitle(page, BAPTISMS)).toBeVisible();
  await expect(button(page, t("registers:record.done"))).toBeVisible();
  await expectNoChanges(page);

  await openPage(app);
  await expect(page.getByText("Vorsatzblatt")).toBeVisible();
});

e2e(
  "the source register finds a source by the wording of a finding",
  async (app) => {
    const page = await openRoute(app, "/sources", t("sources:title"));
    await byRole(page, "searchbox", t("sources:list.search")).fill(
      "Huffschmidts"
    );

    const register = byRole(page, "navigation", t("sources:title"));
    await expect(
      register.getByText(
        `${t("registers:search.origin.citation")} · … Joh. Christoph Lindners Huffschmidts Söhnlein.`,
        { exact: true }
      )
    ).toBeVisible();
    await expect(register.getByRole("link")).toHaveCount(1);
    await expect(linkStarting(register, BAPTISMS)).toBeVisible();
  }
);

e2e("a citation proves what it says of a person, kind by kind", async (app) => {
  const page = await openEdit(app);
  const row = citation(page, "Vorsatzblatt");
  await button(row, t("sources:prove.start")).click();
  await pickPerson(page, t("sources:prove.pick"), "Lindner, Johann Gottlieb");
  const panel = byRole(
    row,
    "group",
    t("sources:prove.panel", { name: "Johann Gottlieb Lindner" })
  );
  await byRole(
    panel,
    "checkbox",
    `${t("sources:prove.kind.union")} (1)`
  ).click();
  await button(
    panel,
    t("sources:prove.action", { count: 7, formatted: "7" })
  ).click();
  await saveRecord(page, BIBLE);

  await app.reopen();
  // The three persons it named before, then his statements by person and
  // his wedding at the union.
  const stored = citation(page, "Vorsatzblatt");
  await expect(stored.getByRole("link")).toHaveText([
    // A person's initials stand before the name, in place of a portrait.
    /August Wilhelm Lindner$/u,
    /Friederike Wilhelmine Lindner$/u,
    /Carl August Lindner$/u,
    /Johann Gottlieb Lindner$/u,
    "Johann Gottlieb Lindner & Maria Rosina Richter",
  ]);
  await expect(stored).toContainText(
    [
      t("persons:evidence.claim.name"),
      t("persons:evidence.claim.parents"),
      t("domain:eventType.birth"),
      t("domain:eventType.baptism"),
      t("domain:eventType.death"),
      t("domain:eventType.occupation"),
    ].join(" · ")
  );
});

e2e("a citation can prove a whole line below a person", async (app) => {
  const page = await openEdit(app);
  const row = citation(page, "Vorsatzblatt");
  await button(row, t("sources:prove.start")).click();
  await pickPerson(page, t("sources:prove.pick"), "Lindner, Johann Gottlieb");
  const panel = byRole(
    row,
    "group",
    t("sources:prove.panel", { name: "Johann Gottlieb Lindner" })
  );
  await byRole(panel, "radio", t("sources:prove.scope.descendants")).click();
  await expect(
    panel.getByText(
      `${t("sources:prove.persons", { count: 29, formatted: "29" })}, ${t("sources:prove.partners")}`
    )
  ).toBeVisible();
  await button(
    panel,
    t("sources:prove.action", { count: LINE, formatted: `${LINE}` })
  ).click();
  await saveRecord(page, BIBLE);

  await app.reopen();
  await expect(
    button(
      citation(page, "Vorsatzblatt"),
      t("sources:citations.moreProves", { count: 32 })
    )
  ).toBeVisible();
});

e2e(
  "one statement of a kind is left out of what a citation proves",
  async (app) => {
    const page = await openEdit(app);
    const row = citation(page, "Vorsatzblatt");
    await button(row, t("sources:prove.start")).click();
    await pickPerson(page, t("sources:prove.pick"), "Lindner, Johann Gottlieb");
    const panel = byRole(
      row,
      "group",
      t("sources:prove.panel", { name: "Johann Gottlieb Lindner" })
    );
    await byRole(panel, "radio", t("sources:prove.scope.descendants")).click();
    const birth = t("domain:eventType.birth");
    await button(
      panel,
      t("sources:prove.each", { count: BIRTHS, kind: birth })
    ).click();
    await byRole(
      panel,
      "checkbox",
      "Carl August Lindner 19. April 1818"
    ).click();
    await expect(
      byRole(
        panel,
        "checkbox",
        `${birth} (${t("sources:prove.someOf", { taken: BIRTHS - 1, total: BIRTHS })})`
      )
    ).toHaveAttribute("aria-checked", "mixed");
    await button(
      panel,
      t("sources:prove.action", { count: LINE - 1, formatted: `${LINE - 1}` })
    ).click();
    await saveRecord(page, BIBLE);

    // Carl August stays named for his other statements, not for his birth.
    await openEditPage(app, sourceRoute(app), BIBLE);
    const stored = citation(page, "Vorsatzblatt");
    await expect(
      button(
        stored,
        t("sources:citations.unlinkOne", {
          claim: birth,
          name: "Carl August Lindner",
        })
      )
    ).toHaveCount(0);
    await expect(
      button(
        stored,
        t("sources:citations.unlinkOne", {
          claim: t("domain:eventType.death"),
          name: "Carl August Lindner",
        })
      )
    ).toBeVisible();
  }
);

e2e("one statement is taken off a citation alone", async (app) => {
  const page = await openEdit(app);
  const row = citation(page, "Vorsatzblatt");
  await button(row, t("sources:prove.start")).click();
  await pickPerson(page, t("sources:prove.pick"), "Lindner, Johann Gottlieb");
  const panel = byRole(
    row,
    "group",
    t("sources:prove.panel", { name: "Johann Gottlieb Lindner" })
  );
  await button(
    panel,
    t("sources:prove.action", { count: 8, formatted: "8" })
  ).click();
  const birth = button(
    row,
    t("sources:citations.unlinkOne", {
      claim: t("domain:eventType.birth"),
      name: "Johann Gottlieb Lindner",
    })
  );
  await birth.click();
  await expect(birth).toHaveCount(0);
  await expect(
    button(
      row,
      t("sources:citations.unlinkOne", {
        claim: t("domain:eventType.death"),
        name: "Johann Gottlieb Lindner",
      })
    )
  ).toBeVisible();
  await saveRecord(page, BIBLE);
});

e2e("a scan is added to a source and kept on Save", async (app) => {
  const page = await openEdit(app);
  const scans = region(page, t("sources:scan.label"));
  await pickFiles(button(scans, t("sources:scan.add")), [
    pictureFile("bibel-seite-1.png"),
  ]);
  await expect(scans.getByRole("img", { name: "bibel-seite-1" })).toBeVisible();
  await expectChanges(page, 1);
  await saveRecord(page, BIBLE);

  await app.reopen();
  await expect(
    region(page, t("sources:scan.label")).getByRole("img", {
      name: "bibel-seite-1",
    })
  ).toBeVisible();
});

e2e("a scan dropped on the source while editing is added", async (app) => {
  const page = await openEdit(app);
  const scans = region(page, t("sources:scan.label"));
  // Without a scan the page has a place for the first one.
  const place = scans.getByText(t("sources:scan.drop"));
  const transfer = await page.evaluateHandle(
    ({ bytes, name }) => {
      const files = new DataTransfer();
      const data = Uint8Array.from(
        atob(bytes),
        (char) => char.codePointAt(0) ?? 0
      );
      files.items.add(new File([data], name, { type: "image/png" }));
      return files;
    },
    {
      bytes: pictureFile("x.png").buffer.toString("base64"),
      name: "bibel-seite-2.png",
    }
  );
  await place.dispatchEvent("dragover", { dataTransfer: transfer });
  await place.dispatchEvent("drop", { dataTransfer: transfer });
  await expect(scans.getByRole("img", { name: "bibel-seite-2" })).toBeVisible();
  await expectChanges(page, 1);
});

const scan = (number: number) => t("sources:scan.number", { number });

e2e(
  "a citation turns to its scan, and gets one that is shown",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openEdit(app, BAPTISMS);
    const first = citation(page, "S. 31, Nr. 4");
    await button(first, t("sources:scan.assign", { number: 1 })).click();
    await expectChanges(page, 1);
    await saveRecord(page, BAPTISMS);

    await app.reopen();
    await expect(button(first, scan(1))).toBeVisible();
    await button(first, scan(2)).click();
    await expect(
      region(page, t("sources:scan.label")).getByText(
        t("sources:scan.position", { current: 2, total: 6 })
      )
    ).toBeVisible();
    await expect(button(first, scan(2))).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  }
);

e2e(
  "a long source is searched for a person",
  { fixture: "hartmann" },
  async (app) => {
    const title = "Kirchenbuch Oberlinda, Taufen 1760–1819";
    const page = await openPage(app, title);
    await byRole(page, "searchbox", t("sources:citations.search")).fill(
      "hans carl hartmann"
    );
    await expect(citation(page, "S. 7, Nr. 3")).toBeVisible();
    await expect(citation(page, "S. 1, Nr. 3")).toHaveCount(0);

    // The way back from another page leads to the same rows.
    await openRoute(app, "/sources", t("shell:nav.sources"));
    await page.goBack();
    await expect(pageTitle(page, title)).toBeVisible();
    await expect(
      byRole(page, "searchbox", t("sources:citations.search"))
    ).toHaveValue("hans carl hartmann");
    await expect(citation(page, "S. 1, Nr. 3")).toHaveCount(0);
  }
);

e2e(
  "citations added to a long source stay in sight, also while it is searched",
  { fixture: "hartmann" },
  async (app) => {
    const page = await openEdit(app, "Kirchenbuch Oberlinda, Taufen 1760–1819");
    await byRole(page, "searchbox", t("sources:citations.search")).fill(
      "hans carl hartmann"
    );
    await expect(citation(page, "S. 1, Nr. 3")).toHaveCount(0);
    for (const place of ["Einband", "Vorsatz"]) {
      await button(citations(page), t("sources:citations.add")).click();
      await textbox(
        citation(page, t("sources:citations.noPage")),
        t("persons:citationEditor.page")
      ).fill(place);
    }
    await expect(citation(page, "Einband")).toBeVisible();
    await expect(citation(page, "Vorsatz")).toBeVisible();
  }
);

e2e(
  "the list shows the document of a source, and large under the pointer",
  { fixture: "lindner-media" },
  async (app) => {
    await app.goto("/sources");
    const row = app.page.getByRole("link", { name: BAPTISMS });
    await row.locator("img").hover();
    await expect(
      app.page.getByRole("img", { name: `${BAPTISMS}, S. 112, Nr. 9` })
    ).toBeVisible();

    // The preview lies over the title, which can still be pressed.
    await row.getByText(BAPTISMS).click();
    await expect(pageTitle(app.page, BAPTISMS)).toBeVisible();
  }
);

e2e(
  "a scan is zoomed by a pinch and stands whole again after a double press",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openRoute(
      app,
      `/sources/${app.demo.sourceId(BAPTISMS)}`,
      BAPTISMS
    );
    await expectPinchZooms(
      page,
      region(page, t("sources:scan.label")).getByRole("img")
    );
  }
);

/** Where a picture stands on the page, once it is drawn. */
const boxOf = async (picture: Locator) => {
  const box = await picture.boundingBox();
  return box ?? { height: 0, width: 0, x: 0, y: 0 };
};

e2e(
  "a scan that is close up moves with the arrow keys",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openPage(app, BAPTISMS);
    const picture = region(page, t("sources:scan.label")).getByRole("img");
    await picture.hover();
    const whole = await boxOf(picture);
    // Close up after a double press, which also takes the focus there.
    await picture.dblclick();
    const width = async () => {
      const box = await boxOf(picture);
      return Math.round((box.width / whole.width) * 10) / 10;
    };
    await expect.poll(width).toBe(2.5);
    const left = async () => {
      const box = await boxOf(picture);
      return box.x;
    };
    const before = await left();
    await page.keyboard.press("ArrowRight");
    await expect.poll(left).toBeLessThan(before);
    await expect(pageTitle(page, BAPTISMS)).toBeVisible();
  }
);

e2e(
  "a scan is zoomed by two fingers of which one rests",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openPage(app, BAPTISMS);
    const picture = region(page, t("sources:scan.label")).getByRole("img");
    await picture.hover();
    const whole = await boxOf(picture);
    const x = whole.x + whole.width / 2;
    const y = whole.y + whole.height / 2;
    const glass = await page.context().newCDPSession(page);
    const touch = async (type: "touchStart" | "touchMove", apart: number) => {
      await glass.send("Input.dispatchTouchEvent", {
        touchPoints: [
          { id: 0, x, y },
          { id: 1, x: x + apart, y },
        ],
        type,
      });
    };
    await touch("touchStart", 40);
    for (const apart of [60, 80, 100]) {
      await touch("touchMove", apart);
    }
    await glass.send("Input.dispatchTouchEvent", {
      touchPoints: [],
      type: "touchEnd",
    });
    const width = async () => {
      const box = await boxOf(picture);
      return box.width;
    };
    await expect.poll(width).toBeGreaterThan(whole.width * 1.5);
  }
);
