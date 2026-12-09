import { readFile } from "node:fs/promises";

import { DEMO_PROJECT_NAME } from "@urahn/core";

import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  byRoleStarting,
  combobox,
  pageTitle,
  textbox,
} from "./harness/query";
import { choose, openRoute, saveFile } from "./harness/steps";
import { t } from "./harness/text";

// The poster shows the family in four kinds, each with the parts it can
// show, on a surface that zooms; its panels are tabs in the side panel
// beside it, and in the second step it is saved as a file for a print shop.
e2e(
  "a poster is switched between kinds and parts and saved as SVG",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openRoute(app, "/poster", t("poster:title"));
    const kinds = page.getByRole("radiogroup", {
      name: t("poster:kind.label"),
    });
    const parts = page.getByRole("radiogroup", {
      name: t("poster:part.label"),
    });

    const fan = byRole(kinds, "radio", t("poster:kind.fan"));
    await fan.click();
    // Another kind is another address: wait for it before picking a part.
    await expect(fan).toBeChecked();
    await byRole(parts, "radio", t("poster:part.both")).click();
    const tab = (name: string) => byRole(page, "tab", name);
    await tab(t("poster:sections.about")).click();
    await expect(page.getByText(t("poster:about.fan"))).toBeVisible();
    // The fan has no "everyone": that part is not offered.
    await expect(byRole(parts, "radio", t("poster:part.everyone"))).toHaveCount(
      0
    );

    await byRole(kinds, "radio", t("poster:kind.stems")).click();
    await expect(parts).toHaveCount(0);
    await tab(t("poster:sections.about")).click();
    await expect(button(page, t("poster:guide.title"))).toBeVisible();
    // Every stem in a colour of its own; who married in keeps theirs.
    await tab(t("poster:sections.colours")).click();
    const colouring = combobox(page, t("poster:colouring.label"));
    await choose(colouring, t("poster:colouring.stem"));
    await expect(colouring).toHaveText(t("poster:colouring.stem"));

    await byRole(kinds, "radio", t("poster:kind.timeline")).click();
    await expect(
      byRole(parts, "radio", t("poster:part.everyone"))
    ).toBeChecked();

    await byRole(kinds, "radio", t("poster:kind.tree")).click();
    const steps = page.getByRole("radiogroup", {
      name: t("poster:step.label"),
    });
    await byRole(steps, "radio", t("poster:step.print")).click();
    const file = await saveFile(
      byRoleStarting(page, "button", t("poster:export.svg"))
    );
    const svg = await readFile(file, "utf-8");
    expect(svg).toContain("<svg");
    // Who made it stands small in a corner, unless it is switched off.
    expect(svg).toContain("urahn.app");
    expect(svg).not.toContain("aria-label");
  }
);

// The name register is a document of its own: every name of the poster
// with the square where it stands, the squares drawn on the poster.
e2e(
  "a poster's name register lists its names with their squares",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openRoute(app, "/poster", t("poster:title"));
    const steps = page.getByRole("radiogroup", {
      name: t("poster:step.label"),
    });
    await byRole(steps, "radio", t("poster:step.print")).click();
    await button(page, t("poster:register.open")).click();
    await expect(pageTitle(page, t("poster:register.title"))).toBeVisible();
    await expect(page.getByText(t("poster:register.howTo"))).toBeVisible();
    await expect(page.getByText("Wolf, Sabine")).toBeVisible();
    await page.goBack();
    await expect(
      page.getByRole("switch", { name: t("poster:register.grid") })
    ).toBeChecked();
  }
);

// The poster is changed where it is looked at: a press on its legend
// gives that group a colour of its own, a press on its title rewrites it;
// the small "urahn.app" in its corner can be switched off.
e2e(
  "a press on the poster changes a group's colour and the title",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openRoute(
      app,
      "/poster?kind=fan&part=both",
      t("poster:title")
    );
    const title = t("poster:defaultTitle.both", { name: "Sabine Wolf" });
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title }),
    });
    const group = t("poster:legend.side", { name: "Ilse Margarete Winkler" });
    await poster.getByText(group, { exact: true }).click();
    const presets = page.getByRole("listbox", {
      name: t("poster:colours.presets"),
    });
    await presets.getByRole("option").first().click();
    const back = button(page, t("poster:pick.setColour"));
    await expect(back).toBeVisible();
    await back.click();
    await expect(back).toHaveCount(0);
    await button(page, t("common:actions.close")).click();
    await expect(presets).toHaveCount(0);

    await poster.getByText(title, { exact: true }).click();
    await textbox(page, t("poster:titleField")).fill("Unsere Familie");
    await expect(
      page.getByRole("img", {
        name: t("poster:previewLabel", { title: "Unsere Familie" }),
      })
    ).toBeVisible();

    const shown = page.getByRole("img", {
      name: t("poster:previewLabel", { title: "Unsere Familie" }),
    });
    const credit = shown.getByText("urahn.app", { exact: true });
    await expect(credit).toHaveCount(1);
    await byRole(page, "tab", t("poster:sections.look")).click();
    await page.getByRole("switch", { name: t("poster:credit") }).click();
    await expect(credit).toHaveCount(0);
  }
);

// Stems follow the father unless the mother is chosen; a press on a person
// marks their descendants on the whole poster until the mark is taken off.
e2e(
  "stems follow the chosen line and mark a person's descendants",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openRoute(
      app,
      "/poster?kind=stems&part=everyone",
      t("poster:title")
    );
    const descent = page.getByRole("radiogroup", {
      name: t("poster:descent.label"),
    });
    await expect(
      byRole(descent, "radio", t("poster:descent.father"))
    ).toBeChecked();
    const poster = page.getByRole("img", {
      name: t("poster:previewLabel", { title: DEMO_PROJECT_NAME }),
    });
    await poster.getByText("Hans Friedrich", { exact: true }).click();
    await button(
      page,
      t("poster:pick.descendants", { name: "Hans Brandt" })
    ).click();
    const clear = button(page.getByRole("status"), t("poster:mark.clear"));
    await clear.click();
    await expect(clear).toHaveCount(0);

    const mother = byRole(descent, "radio", t("poster:descent.mother"));
    await mother.click();
    await expect(mother).toBeChecked();
    await expect(
      poster.getByText("Sabine Wolf", { exact: true })
    ).toBeVisible();
  }
);
