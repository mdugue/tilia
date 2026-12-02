import type { Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import type { FixtureName } from "./harness/fixtures";
import { button, combobox, pageTitle, status, textbox } from "./harness/query";
import {
  choose,
  createPerson,
  discardChanges,
  openEditPage,
  openRoute,
  pickFiles,
  pictureFile,
} from "./harness/steps";
import { t } from "./harness/text";

// Every address that ends in "/edit" is one edit session: what is done
// there is a draft until Save. Each of them is opened here, changed once
// and left with Cancel, and a page opened anew must show nothing of it.
// A new edit address gets a row; what a single page can do is tested in
// the file of its record.

const SABINE = "Sabine Wolf";
const DIETER = "Dieter Wolf";
const RENATE = "Renate Brandt";
const LINDENTHAL = "Lindenthal";
const BIBLE = "Familienbibel Lindner";
const VILLAGE = "Lindenthal, um 1902";
const DEMO_PERSONS = 34;
const DEMO_MEDIA = 73;

/** The title of a record's page, which is a field while it is edited. */
const titleField = (page: Page, label: string) =>
  textbox(page.getByRole("heading", { level: 2 }), label);

const expectPersons = async (app: App): Promise<void> => {
  const page = await openRoute(app, "/persons", t("registers:persons.title"));
  await expect(
    status(
      page,
      t("registers:persons.count", {
        shown: DEMO_PERSONS,
        total: DEMO_PERSONS,
      })
    )
  ).toBeVisible();
};

const expectMedia = async (app: App): Promise<void> => {
  const page = await openRoute(app, "/media", t("media:title"));
  await expect(
    page.getByText(t("media:count", { count: DEMO_MEDIA }), { exact: true })
  ).toBeVisible();
};

/** Opens a tree in its edit mode and puts a parent on an empty place. */
const addParentInTree = async (
  app: App,
  kind: "graph" | "fan" | "pedigree"
): Promise<Page> => {
  const page = await openRoute(
    app,
    `/tree/${kind}/${app.demo.personId(DIETER)}/edit`,
    t("shell:tree.editTitle")
  );
  // A chart has a place for either parent, both named alike and both
  // leading to the same search; the graph has one.
  await button(page, t("graph:slot.parentOf", { name: DIETER }))
    .first()
    .click();
  await createPerson(page, t("families:link.title.parent"), "Erika Wolf");
  return page;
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

const reopened =
  (title: string) =>
  async (app: App): Promise<void> => {
    await app.reopen();
    await expect(pageTitle(app.page, title)).toBeVisible();
  };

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
    untouched: reopened(SABINE),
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
    untouched: expectPersons,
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
    untouched: reopened(LINDENTHAL),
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
      await app.reopen();
      await expect(pageTitle(app.page, BIBLE)).toBeVisible();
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
    untouched: reopened(VILLAGE),
  },
  {
    back: t("shell:nav.tree"),
    change: async (app) => await addParentInTree(app, "graph"),
    name: "the family tree",
    untouched: expectPersons,
  },
  {
    back: t("shell:nav.tree"),
    change: async (app) => await addParentInTree(app, "fan"),
    name: "the fan chart",
    untouched: expectPersons,
  },
  {
    back: t("shell:nav.tree"),
    change: async (app) => await addParentInTree(app, "pedigree"),
    name: "the pedigree",
    untouched: expectPersons,
  },
];

for (const address of ADDRESSES) {
  e2e(
    `what is changed while editing ${address.name} is dropped with Cancel`,
    { fixture: address.fixture ?? "lindner" },
    async (app) => {
      const page = await address.change(app);
      await expect(
        page.getByText(t("registers:record.changes", { count: 1 }), {
          exact: true,
        })
      ).toBeVisible();
      await button(page, t("common:actions.cancel")).click();
      await discardChanges(page);

      await expect(pageTitle(page, address.back)).toBeVisible();
      await expect(button(page, t("registers:record.edit"))).toBeVisible();
      await address.untouched(app);
    }
  );
}

e2e(
  "a file added while editing is not kept with Cancel",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openEditPage(
      app,
      `/person/${app.demo.personId(SABINE)}`,
      SABINE
    );
    await pickFiles(button(page, t("persons:panels.media.add")), [
      pictureFile("sabine-1990.png"),
    ]);
    await expect(
      textbox(page, t("persons:edit.media.caption", { title: "sabine-1990" }))
    ).toBeVisible();
    await button(page, t("common:actions.cancel")).click();
    await discardChanges(page);

    await expect(pageTitle(page, SABINE)).toBeVisible();
    await expect(button(page, t("registers:record.edit"))).toBeVisible();
    await expectMedia(app);
  }
);

// The page for a new person is no edit address, but what is added on it
// is a draft like there: nothing is stored before the person is.
e2e(
  "a file added to a new person is stored with the person",
  { fixture: "lindner-media", route: "/persons" },
  async (app) => {
    const { page } = app;
    await button(page, t("registers:persons.new")).click();
    await expect(pageTitle(page, t("persons:edit.newTitle"))).toBeVisible();
    await textbox(page, t("persons:name.given")).fill("Greta");
    await textbox(page, t("persons:name.surname")).fill("Neuling");
    await pickFiles(button(page, t("persons:panels.media.add")), [
      pictureFile("greta-1990.png"),
    ]);
    await expect(
      textbox(page, t("persons:edit.media.caption", { title: "greta-1990" }))
    ).toBeVisible();
    await button(page, t("persons:edit.save")).click();

    await expect(pageTitle(page, "Greta Neuling")).toBeVisible();
    await app.reopen();
    await expect(
      page.getByRole("link", {
        exact: true,
        name: t("persons:panels.media.open", { title: "greta-1990" }),
      })
    ).toBeVisible();
  }
);

e2e(
  "a file added to a new person is not kept with Cancel",
  { fixture: "lindner-media", route: "/persons" },
  async (app) => {
    const { page } = app;
    await button(page, t("registers:persons.new")).click();
    await expect(pageTitle(page, t("persons:edit.newTitle"))).toBeVisible();
    await pickFiles(button(page, t("persons:panels.media.add")), [
      pictureFile("greta-1990.png"),
    ]);
    await expect(
      textbox(page, t("persons:edit.media.caption", { title: "greta-1990" }))
    ).toBeVisible();
    await button(page, t("common:actions.cancel")).click();
    await discardChanges(page);

    await expect(pageTitle(page, t("registers:persons.title"))).toBeVisible();
    await expectMedia(app);
  }
);
