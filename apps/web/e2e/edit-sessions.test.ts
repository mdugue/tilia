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
  toast,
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
  ...TREE_KINDS.map((kind): EditAddress => ({
    back: t("shell:nav.family"),
    change: async (app) => {
      const page = await openRoute(
        app,
        `/family/${kind}/${app.demo.personId(PAUL)}/edit`,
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
    back: t("shell:nav.family"),
    change: async (app) => {
      const page = await openRoute(
        app,
        `/family/circle/${app.demo.personId(PAUL)}/edit`,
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
      await cancelEdit(page, address.back);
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

// Back in the browser is a way out like a link: it stores what the page
// holds, also what a field still holds that stores when it is left.
e2e(
  "Back in the browser saves the page, a note still being typed too",
  async (app) => {
    const title = `${DIETER} ∞ ${RENATE}`;
    const route = `/families/${app.demo.familyId(DIETER, RENATE)}`;
    const page = await openEditPage(app, route, title);
    const notes = region(page, t("registers:panels.notes"));
    await textbox(notes, t("persons:panels.notes.new")).fill(
      "Im Gehen notiert"
    );
    await page.goBack();
    await expect(pageTitle(page, t("shell:nav.overview"))).toBeVisible();
    await expect(toast(page, t("common:feedback.saved"))).toBeVisible();

    await app.goto(route);
    await expect(pageTitle(page, title)).toBeVisible();
    await expect(notes.getByText("Im Gehen notiert")).toBeVisible();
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

// A record that was added while editing is not there before the page is
// stored. The way to it stores the page, asks nothing, and arrives where
// the person can be edited further.
e2e("a person added while editing opens to be edited further", async (app) => {
  const page = await openEditPage(
    app,
    `/families/${app.demo.familyId(DIETER, RENATE)}`,
    `${DIETER} ∞ ${RENATE}`
  );
  await button(page, t("families:detail.addChild")).click();
  await createPerson(page, t("families:link.title.child"), "Ernst Wolf");
  await linkStarting(page.getByRole("main"), "Ernst Wolf").click();

  await expect(pageTitle(page, "Ernst Wolf")).toBeVisible();
  await expect(button(page, t("registers:record.done"))).toBeVisible();
  await expectNoChanges(page);
  await app.reopen();
  await expect(pageTitle(page, "Ernst Wolf")).toBeVisible();
});

// Taking that step back takes the person away whose page it led to: the
// note leads back to the page that had added them.
e2e(
  "taking back the page that added a person leads back to it",
  async (app) => {
    const title = `${DIETER} ∞ ${RENATE}`;
    const page = await openEditPage(
      app,
      `/families/${app.demo.familyId(DIETER, RENATE)}`,
      title
    );
    await button(page, t("families:detail.addChild")).click();
    await createPerson(page, t("families:link.title.child"), "Ernst Wolf");
    await linkStarting(page.getByRole("main"), "Ernst Wolf").click();
    await expect(pageTitle(page, "Ernst Wolf")).toBeVisible();

    await button(page, t("common:actions.undo")).click();
    await expect(pageTitle(page, title)).toBeVisible();
    await expect(
      linkStarting(page.getByRole("main"), "Ernst Wolf")
    ).toHaveCount(0);
  }
);

// The page for a new person is no edit address, but what is added on it
// is a draft like there: nothing is stored before the person is.
const openNewPerson = async (app: App): Promise<Page> => {
  const { page } = app;
  await button(page, t("registers:persons.new")).click();
  await expect(pageTitle(page, t("persons:edit.newTitle"))).toBeVisible();
  return page;
};

e2e(
  "saving a new person with nothing entered says what is missing",
  { route: "/family/list" },
  async (app) => {
    const page = await openNewPerson(app);
    await button(page, t("persons:edit.save")).click();
    await expect(toast(page, t("persons:edit.nothingYet"))).toBeVisible();
    await expect(pageTitle(page, t("persons:edit.newTitle"))).toBeVisible();
  }
);

e2e(
  "a file added to a new person is stored with the person",
  { route: "/family/list" },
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

// A file the page for a new person took in is not there without the
// person: the way to it creates the person first.
e2e(
  "a file added to a new person opens once the person is created",
  { route: "/family/list" },
  async (app) => {
    const page = await openNewPerson(app);
    await textbox(page, t("persons:name.given")).fill("Greta");
    await addPicture(page, "greta-1990");
    await byRole(
      page,
      "link",
      t("persons:panels.media.open", { title: "greta-1990" })
    ).click();

    await expect(pageTitle(page, "greta-1990")).toBeVisible();
    await expectPersons(app, DEMO_PERSONS + 1);
  }
);

e2e(
  "a file added to a new person is not kept with Cancel",
  { fixture: "lindner-media", route: "/family/list" },
  async (app) => {
    const page = await openNewPerson(app);
    await addPicture(page, "greta-1990");
    await button(page, t("common:actions.cancel")).click();
    await discardChanges(page);

    await expect(pageTitle(page, t("registers:persons.title"))).toBeVisible();
    await expectNoNewFile(app);
  }
);

// Turning a phone or drawing the window narrower changes the frame around
// the page (`useMobileChrome`), which must wait for the end of the draft.
e2e("what is typed outlives another width of the window", async (app) => {
  const { page } = app;
  await openEditPage(app, `/person/${app.demo.personId(SABINE)}`, SABINE);
  const given = titleField(page, t("persons:name.given"));
  await given.fill("Sabina");
  await page.setViewportSize({ height: 800, width: 600 });
  await expect(given).toHaveValue("Sabina");
  // The frame is still the one with the sidebar, and so is its button.
  const sidebar = page.getByRole("navigation", {
    exact: true,
    name: t("shell:nav.label"),
  });
  await expect(sidebar).toBeVisible();
  await button(page, t("shell:sidebar.toggle")).click();
  await expect(sidebar).toBeHidden();
  await button(page, t("shell:sidebar.toggle")).click();
  await expect(sidebar).toBeVisible();
  await page.setViewportSize({ height: 800, width: 1280 });
  await expect(given).toHaveValue("Sabina");
  await page.setViewportSize({ height: 800, width: 600 });
  await saveRecord(page, "Sabina Wolf");
  // Read again, the page has the frame of a phone: the register it leads
  // back to begins with the way to the navigation.
  await page
    .getByRole("main")
    .getByRole("link", { exact: true, name: t("registers:persons.title") })
    .click();
  await expect(button(page, t("shell:sidebar.open"))).toBeVisible();
  await app.goto(`/person/${app.demo.personId(SABINE)}`);
  await expect(pageTitle(page, "Sabina Wolf")).toBeVisible();
});
