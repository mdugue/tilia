import type { Locator, Page } from "@playwright/test";

import type { App } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import { DEMO_MEDIA } from "./harness/fixtures";
import {
  button,
  byRole,
  byRoleStarting,
  pageTitle,
  question,
  region,
  textbox,
} from "./harness/query";
import {
  askToDelete,
  createPerson,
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

const FIXTURE = { fixture: "lindner-media" } as const;
const VILLAGE = "Lindenthal, um 1902";
const FAMILY_PICTURE = "Familie Lindner, 1867";
const CARL = "Carl August Lindner";
const CLARA = "Clara Therese Neumann";
const KLAUS = "Klaus Brandt";
const KLAUS_PORTRAIT = "Klaus Brandt, um 1972";
const KLAUS_GRAVE = "Grabstein Klaus Brandt";

const mediaRoute = (app: App, title: string): string =>
  `/media/${app.demo.mediaId(title)}`;

const openPage = async (app: App, title: string): Promise<Page> =>
  await openRoute(app, mediaRoute(app, title), title);

const openEdit = async (app: App, title: string): Promise<Page> =>
  await openEditPage(app, mediaRoute(app, title), title);

const openRegister = async (app: App): Promise<Page> =>
  await openRoute(app, "/media", t("media:title"));

const openPersonEdit = async (app: App, name: string): Promise<Page> =>
  await openEditPage(app, `/person/${app.demo.personId(name)}`, name);

/** The records a media item is attached to. */
const links = (page: Page): Locator => region(page, t("media:links.title"));

/** The row of a linked record on the page of a media item. */
const linkRow = (page: Page, name: string): Locator =>
  links(page)
    .getByRole("listitem")
    .filter({
      has: byRole(page, "link", name),
    });

const unlink = async (page: Page, name: string): Promise<void> => {
  await button(page, t("media:links.unlinkNamed", { name })).click();
};

/** The pictures of a person on their profile. */
const personMedia = (page: Page): Locator =>
  byRole(page, "list", t("persons:panels.tab.media"));

const shown = (title: string): string =>
  t("persons:panels.media.open", { title });

/** One picture of a person, with what can be done to it while editing. */
const mediaTile = (page: Page, title: string): Locator =>
  personMedia(page)
    .getByRole("listitem")
    .filter({ has: byRole(page, "link", shown(title)) });

e2e(
  "title, description, date and transcription are saved",
  FIXTURE,
  async (app) => {
    const page = await openEdit(app, VILLAGE);
    await textbox(page, t("media:fields.title")).fill("Lindenthal von Süden");
    await textbox(page, t("media:fields.description")).fill(
      "Blick vom Mühlberg."
    );
    await textbox(page, t("media:fields.date")).fill("12.5.1903");
    await textbox(page, t("media:fields.transcription")).fill(
      "Gruß aus Lindenthal"
    );
    await byRole(
      page,
      "radio",
      t("domain:transcriptionStatus.verified")
    ).click();
    await expect(
      page.getByText(t("registers:record.changes", { count: 5 }))
    ).toBeVisible();
    await saveRecord(page, "Lindenthal von Süden");

    await app.reload();
    await expect(pageTitle(page, "Lindenthal von Süden")).toBeVisible();
    const main = page.getByRole("main");
    await expect(main.getByText("Blick vom Mühlberg.")).toBeVisible();
    await expect(main.getByText("Gruß aus Lindenthal")).toBeVisible();
    await expect(main.getByText("12. Mai 1903").first()).toBeVisible();
  }
);

e2e("a media item is linked to a person", FIXTURE, async (app) => {
  const page = await openEdit(app, VILLAGE);
  await button(page, t("media:links.person")).click();
  await pickPerson(page, t("media:links.person"), "Wolf, Sabine");
  await expect(linkRow(page, "Sabine Wolf")).toBeVisible();
  await saveRecord(page, VILLAGE);

  await app.goto(`/person/${app.demo.personId("Sabine Wolf")}`);
  await expect(pageTitle(page, "Sabine Wolf")).toBeVisible();
  await expect(byRole(personMedia(page), "link", shown(VILLAGE))).toBeVisible();
});

e2e(
  "a media item is linked to a person who is created on the way",
  FIXTURE,
  async (app) => {
    const page = await openEdit(app, VILLAGE);
    await button(page, t("media:links.person")).click();
    await createPerson(page, t("media:links.person"), "Frieda Engel");
    await expect(linkRow(page, "Frieda Engel")).toBeVisible();
    await saveRecord(page, VILLAGE);

    await app.reopen();
    await byRole(linkRow(page, "Frieda Engel"), "link", "Frieda Engel").click();
    await expect(pageTitle(page, "Frieda Engel")).toBeVisible();
    await expect(
      byRole(personMedia(page), "link", shown(VILLAGE))
    ).toBeVisible();
  }
);

e2e("a link of a media item is removed", FIXTURE, async (app) => {
  const page = await openEdit(app, FAMILY_PICTURE);
  await unlink(page, "Anna Martha Krause");
  await expect(linkRow(page, "Anna Martha Krause")).toHaveCount(0);
  await expect(linkRow(page, "Paul Richard Lindner")).toBeVisible();
  await saveRecord(page, FAMILY_PICTURE);

  await app.reopen();
  await expect(linkRow(page, "Paul Richard Lindner")).toBeVisible();
  await expect(linkRow(page, "Anna Martha Krause")).toHaveCount(0);
});

e2e("a removed link is kept after all", FIXTURE, async (app) => {
  const page = await openEdit(app, FAMILY_PICTURE);
  await unlink(page, "Anna Martha Krause");
  await unlink(page, "Paul Richard Lindner");
  const gone = links(page)
    .getByRole("listitem")
    .filter({ hasText: "Anna Martha Krause" });
  await button(gone, t("registers:record.restore")).click();
  await expect(linkRow(page, "Anna Martha Krause")).toBeVisible();
  await saveRecord(page, FAMILY_PICTURE);

  await app.reopen();
  await expect(linkRow(page, "Anna Martha Krause")).toBeVisible();
  await expect(linkRow(page, "Paul Richard Lindner")).toHaveCount(0);
});

const CARL_AND_CLARA = `${CARL} & ${CLARA}`;

e2e("a picture region is typed in, saved and removed", FIXTURE, async (app) => {
  const page = await openEdit(app, FAMILY_PICTURE);
  const row = linkRow(page, CARL_AND_CLARA);
  await button(row, t("media:regions.add")).click();
  await button(row, t("media:regions.typeValues")).click();
  await textbox(row, t("media:regions.x")).fill("10");
  await textbox(row, t("media:regions.y")).fill("20");
  await textbox(row, t("media:regions.width")).fill("30");
  await textbox(row, t("media:regions.height")).fill("40");
  await page.keyboard.press("Tab");
  // The region is part of the page's draft, with nothing to apply first.
  await expectChanges(page, 1);
  await saveRecord(page, FAMILY_PICTURE);

  await openEdit(app, FAMILY_PICTURE);
  await expect(button(row, t("media:regions.remove"))).toBeVisible();
  await button(row, t("media:regions.typeValues")).click();
  await expect(textbox(row, t("media:regions.width"))).toHaveValue("30");
  await expect(textbox(row, t("media:regions.height"))).toHaveValue("40");

  await button(row, t("media:regions.remove")).click();
  await expect(button(row, t("media:regions.add"))).toBeVisible();
  await expectChanges(page, 1);
  await saveRecord(page, FAMILY_PICTURE);
  await openEdit(app, FAMILY_PICTURE);
  await expect(button(row, t("media:regions.add"))).toBeVisible();
});

e2e(
  "a typed picture region is cut to fit the picture",
  FIXTURE,
  async (app) => {
    const page = await openEdit(app, FAMILY_PICTURE);
    const row = linkRow(page, CARL_AND_CLARA);
    await button(row, t("media:regions.add")).click();
    await button(row, t("media:regions.typeValues")).click();
    await textbox(row, t("media:regions.width")).fill("50");
    await textbox(row, t("media:regions.x")).fill("90");
    await textbox(row, t("media:regions.y")).fill("abc");
    await page.keyboard.press("Tab");

    await expect(textbox(row, t("media:regions.width"))).toHaveValue("10");
    await expect(textbox(row, t("media:regions.y"))).toHaveValue("25");
    await saveRecord(page, FAMILY_PICTURE);

    await openEdit(app, FAMILY_PICTURE);
    await button(row, t("media:regions.typeValues")).click();
    await expect(textbox(row, t("media:regions.x"))).toHaveValue("90");
    await expect(textbox(row, t("media:regions.width"))).toHaveValue("10");
  }
);

e2e("the keys take back a picture region", FIXTURE, async (app) => {
  const page = await openEdit(app, FAMILY_PICTURE);
  const row = linkRow(page, CARL_AND_CLARA);
  await button(row, t("media:regions.add")).click();
  await expect(button(row, t("media:regions.remove"))).toBeVisible();
  await expectChanges(page, 1);

  await page.keyboard.press("ControlOrMeta+z");
  await expect(button(row, t("media:regions.add"))).toBeVisible();
  await expectNoChanges(page);
});

e2e("a picture region is moved with the arrow keys", FIXTURE, async (app) => {
  const page = await openEdit(app, FAMILY_PICTURE);
  const row = linkRow(page, "Paul Richard Lindner");
  await button(row, t("media:regions.typeValues")).click();
  await expect(textbox(row, t("media:regions.x"))).toHaveValue(/\d/u);
  const before = await textbox(row, t("media:regions.x")).inputValue();
  await button(row, t("media:regions.markOnPicture")).click();

  await byRole(row, "slider", t("media:regions.selection")).focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expectChanges(page, 1);
  await saveRecord(page, FAMILY_PICTURE);

  await openEdit(app, FAMILY_PICTURE);
  await button(row, t("media:regions.typeValues")).click();
  // Two steps to the right: a larger x, not merely another one.
  await expect(textbox(row, t("media:regions.x"))).toHaveValue(/\d/u);
  const after = await textbox(row, t("media:regions.x")).inputValue();
  expect(Number(after)).toBeGreaterThan(Number(before));
});

e2e("files are imported into the media register", FIXTURE, async (app) => {
  const page = await openRegister(app);
  await expect(
    page.getByText(t("media:count", { count: DEMO_MEDIA }), { exact: true })
  ).toBeVisible();
  await pickFiles(button(page, t("media:import.action")), [
    pictureFile("taufschein-1903.png"),
  ]);

  // One imported file opens right away, titled by its name.
  await expect(pageTitle(page, "taufschein-1903")).toBeVisible();
  await app.reopen();
  await expect(pageTitle(page, "taufschein-1903")).toBeVisible();
  await app.goto("/media");
  await expect(
    page.getByText(t("media:count", { count: DEMO_MEDIA + 1 }), { exact: true })
  ).toBeVisible();
});

e2e(
  "a file that is already there is not imported twice",
  FIXTURE,
  async (app) => {
    const page = await openRegister(app);
    const importButton = button(page, t("media:import.action"));
    await pickFiles(importButton, [pictureFile("taufschein-1903.png")]);
    await expect(pageTitle(page, "taufschein-1903")).toBeVisible();
    await openRegister(app);

    await pickFiles(importButton, [pictureFile("taufschein-kopie.png")]);
    await expect(
      page.getByText(t("media:import.duplicates", { count: 1 }), {
        exact: true,
      })
    ).toBeVisible();
    await expect(
      page.getByText(t("media:count", { count: DEMO_MEDIA + 1 }), {
        exact: true,
      })
    ).toBeVisible();
  }
);

e2e("a file of an unsupported type is refused", FIXTURE, async (app) => {
  const page = await openRegister(app);
  await pickFiles(button(page, t("media:import.action")), [
    {
      buffer: Buffer.from("PK"),
      mimeType: "application/zip",
      name: "scans.zip",
    },
  ]);

  await expect(
    page.getByText(t("media:import.unsupported.title", { count: 1 }))
  ).toBeVisible();
  await expect(
    page.getByText(t("media:count", { count: DEMO_MEDIA }), { exact: true })
  ).toBeVisible();
});

e2e("a media item is deleted and leaves its records", FIXTURE, async (app) => {
  const page = await openPage(app, KLAUS_GRAVE);
  await askToDelete(page);
  await button(
    question(page, t("media:delete.title", { title: KLAUS_GRAVE })),
    t("common:actions.delete")
  ).click();
  await expect(pageTitle(page, KLAUS_GRAVE)).toBeHidden();

  await app.goto(`/person/${app.demo.personId(KLAUS)}`);
  await expect(pageTitle(page, KLAUS)).toBeVisible();
  await expect(
    byRole(personMedia(page), "link", shown(KLAUS_PORTRAIT))
  ).toBeVisible();
  await expect(
    byRole(personMedia(page), "link", shown(KLAUS_GRAVE))
  ).toHaveCount(0);
  await app.goto("/media");
  await expect(
    page.getByText(t("media:count", { count: DEMO_MEDIA - 1 }), { exact: true })
  ).toBeVisible();
});

e2e("a person gets a new file with a caption", FIXTURE, async (app) => {
  const page = await openPersonEdit(app, KLAUS);
  await pickFiles(button(page, t("persons:panels.media.add")), [
    pictureFile("klaus-1990.png"),
  ]);
  await textbox(
    page,
    t("persons:edit.media.caption", { title: "klaus-1990" })
  ).fill("Im Garten, 1990");
  await saveRecord(page, KLAUS);

  await expect(
    byRole(personMedia(page), "link", shown("klaus-1990"))
  ).toBeVisible();
  await expect(personMedia(page).getByText("Im Garten, 1990")).toBeVisible();
  await app.goto(`/person/${app.demo.personId(KLAUS)}/edit`);
  await expect(
    textbox(page, t("persons:edit.media.caption", { title: "klaus-1990" }))
  ).toHaveValue("Im Garten, 1990");
});

e2e("another picture becomes the portrait", FIXTURE, async (app) => {
  const page = await openPersonEdit(app, KLAUS);
  const graveRow = mediaTile(page, KLAUS_GRAVE);
  await button(graveRow, t("persons:panels.media.setPortrait")).click();
  await saveRecord(page, KLAUS);

  await app.goto(`/person/${app.demo.personId(KLAUS)}/edit`);
  await expect(
    button(graveRow, t("persons:panels.media.unsetPortrait"))
  ).toBeVisible();
  await expect(
    button(
      mediaTile(page, KLAUS_PORTRAIT),
      t("persons:panels.media.setPortrait")
    )
  ).toBeVisible();
  // The portrait leads the person's pictures.
  await expect(
    byRole(
      personMedia(page).getByRole("listitem").first(),
      "link",
      shown(KLAUS_GRAVE)
    )
  ).toBeVisible();
});

e2e(
  "a picture picked at the portrait becomes the portrait",
  FIXTURE,
  async (app) => {
    const page = await openPersonEdit(app, KLAUS);
    // With a portrait the picture opens where its part is chosen; another
    // picture is picked from there.
    await button(page, t("persons:edit.portrait.crop")).click();
    await pickFiles(button(page, t("persons:edit.portrait.other")), [
      pictureFile("klaus-1990.png"),
    ]);
    await expect(
      button(
        mediaTile(page, "klaus-1990"),
        t("persons:panels.media.unsetPortrait")
      )
    ).toBeVisible();
    await saveRecord(page, KLAUS);

    await app.goto(`/person/${app.demo.personId(KLAUS)}/edit`);
    await expect(
      button(
        mediaTile(page, "klaus-1990"),
        t("persons:panels.media.unsetPortrait")
      )
    ).toBeVisible();
    await expect(
      button(
        mediaTile(page, KLAUS_PORTRAIT),
        t("persons:panels.media.setPortrait")
      )
    ).toBeVisible();
  }
);

// The picture stays whole; the person's link to it keeps where the face is.
e2e(
  "the part of the portrait that shows the face is chosen",
  FIXTURE,
  async (app) => {
    const page = await openPersonEdit(app, KLAUS);
    const open = button(page, t("persons:edit.portrait.crop"));
    await open.click();
    const whole = button(page, t("persons:edit.portrait.whole"));
    await expect(
      page.getByText(t("persons:edit.portrait.cropHint"))
    ).toBeVisible();
    await expect(whole).toHaveCount(0);
    await byRole(page, "slider", t("media:regions.selection")).focus();
    await page.keyboard.press("ArrowRight");
    await expect(whole).toBeVisible();
    await saveRecord(page, KLAUS);

    await openPersonEdit(app, KLAUS);
    await open.click();
    await expect(whole).toBeVisible();
    await whole.click();
    await expect(whole).toHaveCount(0);
  }
);

e2e("a person can go without a portrait", FIXTURE, async (app) => {
  const page = await openPersonEdit(app, KLAUS);
  await button(page, t("persons:panels.media.unsetPortrait")).click();
  await saveRecord(page, KLAUS);

  await app.goto(`/person/${app.demo.personId(KLAUS)}/edit`);
  await expect(
    button(page, t("persons:panels.media.setPortrait")).first()
  ).toBeVisible();
  await expect(
    button(page, t("persons:panels.media.unsetPortrait"))
  ).toHaveCount(0);
});

e2e(
  "a picture is taken off a person, or kept after all",
  FIXTURE,
  async (app) => {
    const page = await openPersonEdit(app, KLAUS);
    await button(
      page,
      t("persons:edit.media.remove", { title: KLAUS_GRAVE })
    ).click();
    await button(
      page,
      t("persons:edit.media.remove", { title: KLAUS_PORTRAIT })
    ).click();
    await button(
      page,
      t("persons:edit.media.restore", { title: KLAUS_PORTRAIT })
    ).click();
    await saveRecord(page, KLAUS);

    await expect(
      byRole(personMedia(page), "link", shown(KLAUS_PORTRAIT))
    ).toBeVisible();
    await expect(
      byRole(personMedia(page), "link", shown(KLAUS_GRAVE))
    ).toHaveCount(0);
    // The file itself stays in the project.
    await app.goto(mediaRoute(app, KLAUS_GRAVE));
    await expect(pageTitle(page, KLAUS_GRAVE)).toBeVisible();
  }
);

e2e("the media register is searched and filtered", FIXTURE, async (app) => {
  const page = await openRegister(app);
  const gallery = byRole(page, "list", t("media:gallery.label"));
  await byRole(page, "searchbox", t("media:gallery.search")).fill("Grabstein");
  await expect(gallery.getByRole("link")).toHaveCount(12);

  await byRole(page, "searchbox", t("media:gallery.search")).fill("");
  const views = byRole(page, "group", t("registers:filters.presets"));
  await byRoleStarting(
    views,
    "button",
    t("media:filter.kind.documents")
  ).click();
  await expect(gallery.getByRole("link")).toHaveCount(1);
});

e2e(
  "the media register finds a picture by who it is linked to",
  FIXTURE,
  async (app) => {
    const page = await openRegister(app);
    const gallery = byRole(page, "list", t("media:gallery.label"));
    await byRole(page, "searchbox", t("media:gallery.search")).fill("Sabine");

    // Her portrait and wedding photo by their titles, the family pictures
    // by the person on them.
    await expect(gallery.getByRole("link")).toHaveCount(4);
    await expect(
      gallery
        .getByText(`${t("registers:search.origin.linked")} · Sabine Wolf`, {
          exact: true,
        })
        .first()
    ).toBeVisible();
  }
);

e2e(
  "a picture is taken off a family, or kept after all",
  FIXTURE,
  async (app) => {
    const family = `${CARL} ∞ ${CLARA}`;
    const route = `/families/${app.demo.familyId(CARL, CLARA)}`;
    const page = await openEditPage(app, route, family);
    const remove = button(
      page,
      t("persons:edit.media.remove", { title: FAMILY_PICTURE })
    );
    await remove.click();
    await button(
      page,
      t("persons:edit.media.restore", { title: FAMILY_PICTURE })
    ).click();
    await expect(remove).toBeVisible();
    await remove.click();
    await saveRecord(page, family);

    await app.reopen();
    await expect(pageTitle(page, family)).toBeVisible();
    await expect(
      byRole(personMedia(page), "link", shown(FAMILY_PICTURE))
    ).toHaveCount(0);
    // The picture stays with the people on it.
    await app.goto(`/person/${app.demo.personId(CARL)}`);
    await expect(pageTitle(page, CARL)).toBeVisible();
    await expect(
      byRole(personMedia(page), "link", shown(FAMILY_PICTURE))
    ).toBeVisible();
  }
);

e2e(
  "a picture taken off a person is no longer their portrait",
  FIXTURE,
  async (app) => {
    const page = await openEdit(app, KLAUS_PORTRAIT);
    await unlink(page, KLAUS);
    await saveRecord(page, KLAUS_PORTRAIT);

    await openPersonEdit(app, KLAUS);
    await expect(mediaTile(page, KLAUS_GRAVE)).toBeVisible();
    await expect(mediaTile(page, KLAUS_PORTRAIT)).toHaveCount(0);
    // Without a portrait a person is shown by their initials.
    await expect(button(page, t("persons:edit.portrait.change"))).toHaveText(
      "KB"
    );
  }
);

e2e("a picture is zoomed by a pinch", FIXTURE, async (app) => {
  const page = await openPage(app, FAMILY_PICTURE);
  await expectPinchZooms(
    page,
    byRole(page, "group", FAMILY_PICTURE).getByRole("img")
  );
});

e2e(
  "a picture stays in place when its original has loaded, and with it the zoom",
  FIXTURE,
  async (app) => {
    // The thumbnail stands there for a moment only, so what leaves the page is
    // noted from before it opens.
    await app.page.evaluate(() => {
      const replaced: string[] = [];
      Reflect.set(globalThis, "urahnReplaced", replaced);
      new MutationObserver((changes) => {
        for (const node of changes.flatMap((change) => [
          ...change.removedNodes,
        ])) {
          const picture =
            node instanceof Element && node.querySelector("[data-picture]");
          if (picture) {
            replaced.push(picture.outerHTML.slice(0, 80));
          }
        }
      }).observe(document, { childList: true, subtree: true });
    });
    const page = await openPage(app, FAMILY_PICTURE);
    await expect(
      byRole(page, "group", FAMILY_PICTURE).getByRole("img")
    ).toHaveAttribute("src", /^blob:/u);
    expect(
      await page.evaluate(() =>
        String(Reflect.get(globalThis, "urahnReplaced"))
      )
    ).toBe("");
  }
);
