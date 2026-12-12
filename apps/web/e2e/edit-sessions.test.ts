import type { Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import { DEMO_MEDIA, DEMO_PERSONS } from "./harness/fixtures";
import type { FixtureName } from "./harness/fixtures";
import {
  button,
  byRole,
  combobox,
  linkStarting,
  pageTitle,
  region,
  textbox,
  titleField,
} from "./harness/query";
import {
  cancelEdit,
  choose,
  createPerson,
  discardChanges,
  expectChanges,
  expectNoChanges,
  expectPersons,
  openEditPage,
  openRoute,
  pickFiles,
  pictureFile,
  saveFirst,
  saveRecord,
} from "./harness/steps";
import { t } from "./harness/text";

// Every address that ends in "/edit" is one edit session: what is done
// there is a draft until Save. Each of them is opened here, changed once
// and left with Cancel, and a page opened anew must show nothing of it.
// A new edit address gets a row; what a single page can do is tested in
// the file of its record.

const SABINE = "Sabine Wolf";
const DIETER = "Dieter Wolf";
/** Sabine's great-grandfather, the first of her line without parents. */
const PAUL = "Paul Wolf";
const RENATE = "Renate Brandt";
const LINDENTHAL = "Lindenthal";
const BIBLE = "Familienbibel Lindner";
const VILLAGE = "Lindenthal, um 1902";
const FAMILY_PICTURE = "Familie Lindner, 1867";
const CARL_AND_CLARA = "Carl August Lindner & Clara Therese Neumann";
const TREE_KINDS = ["graph", "fan", "pedigree"] as const;

/** An answers file as the answer page of a question sheet writes it. */
const answersFile = (about: string) => ({
  buffer: Buffer.from(
    JSON.stringify({
      answeredBy: "Tante Hilde",
      answeredOn: "2026-12-05",
      answers: [{ id: "story", text: "Sie lief 1945 nach Lindenthal." }],
      kind: "urahn-answers",
      photos: [],
      sheet: {
        about,
        aboutId: null,
        from: "Manuel",
        lang: "de",
        questions: [{ id: "story", text: "Welche Geschichte wird erzählt?" }],
        to: "Tante Hilde",
        v: 1,
      },
      v: 1,
    })
  ),
  mimeType: "application/json",
  name: "Antworten von Tante Hilde.json",
});

const expectNoNewPerson = async (app: App): Promise<void> => {
  await expectPersons(app, DEMO_PERSONS);
};

const expectNoNewFile = async (app: App): Promise<void> => {
  const page = await openRoute(app, "/media", t("media:title"));
  await expect(
    page.getByText(t("media:count", { count: DEMO_MEDIA }), { exact: true })
  ).toBeVisible();
};

/** A page opened anew still carries the title it had. */
const expectTitle =
  (title: string) =>
  async (app: App): Promise<void> => {
    await app.reopen();
    await expect(pageTitle(app.page, title)).toBeVisible();
  };

/** A picture as a person's page takes it, shown by its caption field. */
const addPicture = async (page: Page, name: string): Promise<void> => {
  await pickFiles(button(page, t("persons:panels.media.add")), [
    pictureFile(`${name}.png`),
  ]);
  await expect(
    textbox(page, t("persons:edit.media.caption", { title: name }))
  ).toBeVisible();
};

interface EditAddress {
  name: string;
  fixture?: FixtureName;
  /** Opens the address and makes one change. */
  change: (app: App) => Promise<Page>;
  /** The title of the page Cancel leads back to. */
  back: string;
  /**
   * Cancel and the question after it. By default Cancel leads to the read
   * state of a record; a tool page has none and only shows its title.
   */
  cancel?: (page: Page, back: string) => Promise<void>;
  /** What a page opened anew shows when nothing was stored. */
  untouched: (app: App) => Promise<void>;
}

const ADDRESSES: EditAddress[] = [
  {
    back: SABINE,
    change: async (app) => {
      const page = await openEditPage(
        app,
        `/person/${app.demo.personId(SABINE)}`,
        SABINE
      );
      await titleField(page, t("persons:name.surname")).fill("Verworfen");
      return page;
    },
    name: "a person",
    untouched: expectTitle(SABINE),
  },
  {
    back: `${DIETER} ∞ ${RENATE}`,
    change: async (app) => {
      const page = await openEditPage(
        app,
        `/families/${app.demo.familyId(DIETER, RENATE)}`,
        `${DIETER} ∞ ${RENATE}`
      );
      await button(page, t("families:detail.addChild")).click();
      await createPerson(page, t("families:link.title.child"), "Ernst Wolf");
      return page;
    },
    name: "a family",
    untouched: expectNoNewPerson,
  },
  {
    back: LINDENTHAL,
    change: async (app) => {
      const page = await openEditPage(
        app,
        `/places/${app.demo.placeId(LINDENTHAL)}`,
        LINDENTHAL
      );
      await titleField(page, t("places:fields.name")).fill("Verworfen");
      return page;
    },
    name: "a place",
    untouched: expectTitle(LINDENTHAL),
  },
  {
    back: BIBLE,
    change: async (app) => {
      const page = await openEditPage(
        app,
        `/sources/${app.demo.sourceId(BIBLE)}`,
        BIBLE
      );
      await choose(
        combobox(page, t("sources:fields.type")),
        t("domain:sourceType.letter")
      );
      return page;
    },
    name: "a source",
    untouched: async (app) => {
      await expectTitle(BIBLE)(app);
      await expect(
        app.page.getByText(t("domain:sourceType.letter"), { exact: true })
      ).toHaveCount(0);
    },
  },
  {
    back: VILLAGE,
    change: async (app) => {
      const page = await openEditPage(
        app,
        `/media/${app.demo.mediaId(VILLAGE)}`,
        VILLAGE
      );
      await textbox(page, t("media:fields.title")).fill("Verworfen");
      return page;
    },
    fixture: "lindner-media",
    name: "a media item",
    untouched: expectTitle(VILLAGE),
  },
  {
    back: VILLAGE,
    change: async (app) => {
      const page = await openRoute(
        app,
        `/workbench/${app.demo.mediaId(VILLAGE)}/edit`,
        t("workbench:title")
      );
      await textbox(page, t("workbench:given")).first().fill("Gottlieb");
      return page;
    },
    fixture: "lindner-media",
    name: "a church book entry",
    untouched: expectNoNewPerson,
  },
  {
    back: t("memories:title"),
    cancel: async (page, back) => {
      await button(page, t("common:actions.cancel")).click();
      await discardChanges(page);
      await expect(pageTitle(page, back)).toBeVisible();
    },
    change: async (app) => {
      const page = await openRoute(app, "/memories", t("memories:title"));
      await pickFiles(button(page, t("memories:compose.openAnswers")), [
        answersFile(SABINE),
      ]);
      await expect(
        pageTitle(page, t("memories:answers.title", { name: "Tante Hilde" }))
      ).toBeVisible();
      return page;
    },
    name: "answers to a question sheet",
    untouched: async (app) => {
      await app.reopen();
      const page = await openRoute(
        app,
        `/person/${app.demo.personId(SABINE)}`,
        SABINE
      );
      await expect(
        page.getByText("Sie lief 1945 nach Lindenthal.")
      ).toHaveCount(0);
    },
  },
  ...TREE_KINDS.map((kind): EditAddress => ({
    back: t("shell:nav.tree"),
    change: async (app) => {
      const page = await openRoute(
        app,
        `/tree/${kind}/${app.demo.personId(PAUL)}/edit`,
        t("shell:tree.editTitle")
      );
      // A chart has a place for either parent, both named alike and both
      // leading to the same search; the graph has one.
      await button(page, t("graph:slot.parentOf", { name: PAUL }))
        .first()
        .click();
      await createPerson(page, t("families:link.title.parent"), "Erika Wolf");
      return page;
    },
    name: `the tree as ${kind}`,
    untouched: expectNoNewPerson,
  })),
  {
    back: t("shell:nav.tree"),
    change: async (app) => {
      const page = await openRoute(
        app,
        `/tree/circle/${app.demo.personId(PAUL)}/edit`,
        t("shell:tree.editTitle")
      );
      await button(
        page,
        t("graph:circle.slot.friendOf", { name: PAUL })
      ).click();
      await createPerson(
        page,
        t("graph:circle.slot.friendOf", { name: PAUL }),
        "Erika Wolf"
      );
      return page;
    },
    name: "the Umfeld of a person",
    untouched: expectNoNewPerson,
  },
];

for (const address of ADDRESSES) {
  e2e(
    `what is changed while editing ${address.name} is dropped with Cancel`,
    { fixture: address.fixture ?? "lindner" },
    async (app) => {
      const page = await address.change(app);
      await expectChanges(page, 1);
      await (address.cancel ?? cancelEdit)(page, address.back);
      await address.untouched(app);
    }
  );
}

e2e(
  "a picture region marked while editing is dropped with Cancel",
  { fixture: "lindner-media" },
  async (app) => {
    const route = `/media/${app.demo.mediaId(FAMILY_PICTURE)}`;
    const page = await openEditPage(app, route, FAMILY_PICTURE);
    const row = region(page, t("media:links.title"))
      .getByRole("listitem")
      .filter({ has: byRole(page, "link", CARL_AND_CLARA) });
    await button(row, t("media:regions.add")).click();
    await expect(button(row, t("media:regions.remove"))).toBeVisible();
    await expectChanges(page, 1);
    await cancelEdit(page, FAMILY_PICTURE);

    await openEditPage(app, route, FAMILY_PICTURE);
    await expect(button(row, t("media:regions.add"))).toBeVisible();
  }
);

e2e(
  "a file added while editing is not kept with Cancel",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openEditPage(
      app,
      `/person/${app.demo.personId(SABINE)}`,
      SABINE
    );
    await addPicture(page, "sabine-1990");
    await cancelEdit(page, SABINE);
    await expectNoNewFile(app);
  }
);

// Back in the browser asks nothing and drops the draft. A field that still
// holds what was typed must not store it on its way out.
e2e(
  "a note still being typed is dropped when the page is left",
  async (app) => {
    const title = `${DIETER} ∞ ${RENATE}`;
    const route = `/families/${app.demo.familyId(DIETER, RENATE)}`;
    const page = await openEditPage(app, route, title);
    const notes = region(page, t("registers:panels.notes"));
    await textbox(notes, t("persons:panels.notes.new")).fill("Nie gespeichert");
    await page.goBack();
    await expect(pageTitle(page, t("shell:nav.overview"))).toBeVisible();

    // A second note is saved: it is stored after whatever the first visit
    // left behind, so by then that would show.
    await openEditPage(app, route, title);
    await textbox(notes, t("persons:panels.notes.new")).fill("Gespeichert");
    await saveRecord(page, title);
    await expect(notes.getByText("Gespeichert", { exact: true })).toBeVisible();
    await expect(notes.getByText("Nie gespeichert")).toHaveCount(0);
  }
);

// A file that is added and taken off again before Save was never there:
// the page holds no change, and Save stores no file that nothing shows.
e2e(
  "a file added to a person and taken off again is not stored",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openEditPage(
      app,
      `/person/${app.demo.personId(SABINE)}`,
      SABINE
    );
    await addPicture(page, "sabine-1990");
    await button(
      page,
      t("persons:edit.media.remove", { title: "sabine-1990" })
    ).click();
    await expectNoChanges(page);

    await titleField(page, t("persons:name.surname")).fill("Wolff");
    // The title shows the new name before it is stored: wait for the read
    // state, or the way to the register races the way back from Save.
    await saveRecord(page, "Sabine Wolff");
    await expectNoNewFile(app);
  }
);

e2e(
  "a file added to a place and taken off again is not stored",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openEditPage(
      app,
      `/places/${app.demo.placeId(LINDENTHAL)}`,
      LINDENTHAL
    );
    await pickFiles(button(page, t("persons:panels.media.add")), [
      pictureFile("lindenthal-1990.png"),
    ]);
    await expectChanges(page, 1);
    await button(
      page,
      t("persons:edit.media.remove", { title: "lindenthal-1990" })
    ).click();
    await expectNoChanges(page);

    await titleField(page, t("places:fields.name")).fill("Lindental");
    // The title shows the new name before it is stored: wait for the read
    // state, or the way to the register races the way back from Save.
    await saveRecord(page, "Lindental");
    await expectNoNewFile(app);
  }
);

// A record that was added while editing is not there before Save. The way
// to it does not offer to drop the changes, which would drop the record.
e2e("a person added while editing is reached by saving first", async (app) => {
  const page = await openEditPage(
    app,
    `/families/${app.demo.familyId(DIETER, RENATE)}`,
    `${DIETER} ∞ ${RENATE}`
  );
  await button(page, t("families:detail.addChild")).click();
  await createPerson(page, t("families:link.title.child"), "Ernst Wolf");
  await linkStarting(page.getByRole("main"), "Ernst Wolf").click();
  await saveFirst(page);

  await expect(pageTitle(page, "Ernst Wolf")).toBeVisible();
  await app.reopen();
  await expect(pageTitle(page, "Ernst Wolf")).toBeVisible();
});

// The page for a new person is no edit address, but what is added on it
// is a draft like there: nothing is stored before the person is.
const openNewPerson = async (app: App): Promise<Page> => {
  const { page } = app;
  await button(page, t("registers:persons.new")).click();
  await expect(pageTitle(page, t("persons:edit.newTitle"))).toBeVisible();
  return page;
};

e2e(
  "a file added to a new person is stored with the person",
  { route: "/persons" },
  async (app) => {
    const page = await openNewPerson(app);
    await textbox(page, t("persons:name.given")).fill("Greta");
    await textbox(page, t("persons:name.surname")).fill("Neuling");
    await addPicture(page, "greta-1990");
    await button(page, t("persons:edit.save")).click();

    await expect(pageTitle(page, "Greta Neuling")).toBeVisible();
    await app.reopen();
    await expect(
      byRole(
        page,
        "link",
        t("persons:panels.media.open", { title: "greta-1990" })
      )
    ).toBeVisible();
  }
);

e2e(
  "a file added to a new person is not kept with Cancel",
  { fixture: "lindner-media", route: "/persons" },
  async (app) => {
    const page = await openNewPerson(app);
    await addPicture(page, "greta-1990");
    await button(page, t("common:actions.cancel")).click();
    await discardChanges(page);

    await expect(pageTitle(page, t("registers:persons.title"))).toBeVisible();
    await expectNoNewFile(app);
  }
);
