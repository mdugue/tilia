import { DEMO_PROJECT_NAME } from "@urahn/core";

import { PHONE } from "./harness/app";
import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  linkStarting,
  pageTitle,
  region,
  textbox,
} from "./harness/query";
import {
  openEditPage,
  openRoute,
  pickFiles,
  pickPerson,
  pictureFile,
} from "./harness/steps";
import { t } from "./harness/text";

// The full view: the picture of a page alone on the screen, still moved,
// zoomed and pressed. The page around it is there again when it ends.

const SABINE = "Sabine Wolf";
const FATHER = "Dieter Wolf";

e2e("a tree fills the screen and leads on to other persons", async (app) => {
  const { page } = app;
  const title = pageTitle(page, t("shell:nav.family"));
  const canvas = (name: string) =>
    byRole(page, "group", t("graph:canvas.label", { name }));
  await openRoute(
    app,
    `/family/graph/${app.demo.personId(SABINE)}`,
    t("shell:nav.family")
  );
  await button(page, t("common:canvas.fullView")).click();
  await expect(button(page, t("common:canvas.leaveFullView"))).toBeVisible();
  await expect(title).toBeHidden();
  await expect(byRole(page, "link", t("shell:nav.family"))).toBeHidden();

  // Another person's tree and another kind of tree stay in the full view.
  await linkStarting(canvas(SABINE), FATHER).click();
  await expect(canvas(FATHER)).toBeVisible();
  await page.keyboard.press("7");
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
    `/family/graph/${app.demo.personId(SABINE)}`,
    t("shell:nav.family")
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
    const style = byRole(page, "tab", t("poster:sections.style"));
    await expect(style).toBeVisible();
    await button(page, t("common:canvas.fullView")).click();
    await expect(button(page, t("common:canvas.leaveFullView"))).toBeVisible();
    await expect(pageTitle(page, t("poster:title"))).toBeHidden();
    await expect(style).toBeHidden();
    await button(page, t("common:canvas.leaveFullView")).click();
    await expect(pageTitle(page, t("poster:title"))).toBeVisible();
  }
);

e2e(
  "a person found on a poster stays in the middle of the full view",
  { drawing: "page" },
  async (app) => {
    const { page } = app;
    await openRoute(app, "/poster?kind=stems&part=everyone", t("poster:title"));
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title: DEMO_PROJECT_NAME }),
    });
    const person = poster.getByText("Tobias", { exact: true });
    await expect(person).toBeVisible();
    await page.keyboard.press("ControlOrMeta+f");
    await pickPerson(page, t("poster:find.action"), "Hahn, Tobias");
    await expect(
      page.getByRole("status").filter({ hasText: "Tobias Hahn" })
    ).toBeVisible();

    await button(page, t("common:canvas.fullView")).click();
    await expect(pageTitle(page, t("poster:title"))).toBeHidden();
    /** How far the person is from the middle of the window, in pixels. */
    const offCentre = async () => {
      const box = await person.boundingBox();
      const size = page.viewportSize();
      return box && size
        ? Math.hypot(
            box.x + box.width / 2 - size.width / 2,
            box.y + box.height / 2 - size.height / 2
          )
        : Number.POSITIVE_INFINITY;
    };
    await expect.poll(offCentre).toBeLessThan(150);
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
