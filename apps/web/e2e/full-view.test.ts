import { PHONE } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  byRoleStarting,
  linkStarting,
  pageTitle,
  region,
  textbox,
} from "./harness/query";
import {
  openEditPage,
  openRoute,
  pickFiles,
  pictureFile,
} from "./harness/steps";
import { t } from "./harness/text";

// The full view: the picture of a page alone on the screen, still moved,
// zoomed and pressed. The page around it is there again when it ends.

const SABINE = "Sabine Wolf";
const FATHER = "Dieter Wolf";

e2e("a tree fills the screen and leads on to other persons", async (app) => {
  const { page } = app;
  const title = pageTitle(page, t("shell:nav.tree"));
  const canvas = (name: string) =>
    byRole(page, "group", t("graph:canvas.label", { name }));
  await openRoute(
    app,
    `/tree/graph/${app.demo.personId(SABINE)}`,
    t("shell:nav.tree")
  );
  await button(page, t("common:canvas.fullView")).click();
  await expect(button(page, t("common:canvas.leaveFullView"))).toBeVisible();
  await expect(title).toBeHidden();
  await expect(byRole(page, "link", t("shell:nav.persons"))).toBeHidden();

  // Another person's tree and another kind of tree stay in the full view.
  await linkStarting(canvas(SABINE), FATHER).click();
  await expect(canvas(FATHER)).toBeVisible();
  await page.keyboard.press("2");
  await expect(
    byRole(page, "group", t("fan:chart.fanTitle", { name: FATHER }))
  ).toBeVisible();
  await expect(title).toBeHidden();

  await page.keyboard.press("Escape");
  await expect(title).toBeVisible();
  await expect(button(page, t("common:canvas.fullView"))).toBeVisible();
});

e2e("the way to a profile ends the full view", async (app) => {
  const { page } = app;
  await openRoute(
    app,
    `/tree/graph/${app.demo.personId(SABINE)}`,
    t("shell:nav.tree")
  );
  // The key comes with the picture it is for.
  await expect(button(page, t("common:canvas.fullView"))).toBeVisible();
  await page.keyboard.press("f");
  await expect(button(page, t("common:canvas.leaveFullView"))).toBeVisible();
  await page.keyboard.press("p");
  await expect(pageTitle(page, SABINE)).toBeVisible();
});

e2e(
  "a poster fills the screen without its panel, on a phone too",
  { viewport: PHONE },
  async (app) => {
    const { page } = app;
    await openRoute(
      app,
      `/poster/${app.demo.personId(SABINE)}?kind=tree`,
      t("poster:title")
    );
    const colours = byRoleStarting(
      page,
      "button",
      t("poster:sections.colours")
    );
    await expect(colours).toBeVisible();
    await button(page, t("common:canvas.fullView")).click();
    await expect(button(page, t("common:canvas.leaveFullView"))).toBeVisible();
    await expect(pageTitle(page, t("poster:title"))).toBeHidden();
    await expect(colours).toBeHidden();
    await button(page, t("common:canvas.leaveFullView")).click();
    await expect(pageTitle(page, t("poster:title"))).toBeVisible();
  }
);

e2e(
  "Escape leaves a picture's full view before it leaves the picture",
  { fixture: "lindner-media" },
  async (app) => {
    const { page } = app;
    const title = "Kirche St. Nikolai, Lindenthal, um 1941";
    await openRoute(app, `/media/${app.demo.mediaId(title)}`, title);
    await expect(button(page, t("common:canvas.fullView"))).toBeVisible();
    await page.keyboard.press("f");
    await expect(button(page, t("common:canvas.leaveFullView"))).toBeVisible();
    await expect(pageTitle(page, title)).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(pageTitle(page, title)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(pageTitle(page, t("shell:nav.media"))).toBeVisible();
  }
);

e2e(
  "a draft outlives the full view, which ends with the last scan",
  { viewport: { height: 800, width: 720 } },
  async (app) => {
    const title = "Familienbibel Lindner";
    const page = await openEditPage(
      app,
      `/sources/${app.demo.sourceId(title)}`,
      title
    );
    const scans = region(page, t("sources:scan.label"));
    await pickFiles(button(scans, t("sources:scan.add")), [
      pictureFile("bibel-seite-1.png"),
    ]);
    const text = textbox(page, t("sources:fields.text"));
    await text.fill("Einträge auf dem Vorsatzblatt.");
    // A filled screen is wider than the narrow window it was; the test sets
    // the sizes itself, which it could not do to a window that fills it.
    await page.evaluate(() => {
      Object.defineProperty(document, "fullscreenEnabled", { value: false });
    });
    await button(page, t("common:canvas.fullView")).click();
    await expect(text).toBeHidden();
    await page.setViewportSize({ height: 900, width: 1440 });
    await expect(button(page, t("common:canvas.leaveFullView"))).toBeVisible();
    await page.setViewportSize({ height: 800, width: 720 });
    await button(page, t("common:canvas.leaveFullView")).click();
    await expect(text).toHaveValue("Einträge auf dem Vorsatzblatt.");

    await button(page, t("common:canvas.fullView")).click();
    await expect(text).toBeHidden();
    await button(scans, t("sources:scan.remove")).click();
    await expect(text).toBeVisible();
  }
);
