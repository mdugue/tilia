import { readFile } from "node:fs/promises";

import { e2e, expect } from "./harness/e2e";
import {
  button,
  byRole,
  byRoleStarting,
  combobox,
  pageTitle,
} from "./harness/query";
import { choose, openRoute, saveFile } from "./harness/steps";
import { t } from "./harness/text";

// The poster shows the family in four kinds, each with the parts it can
// show, on a surface that zooms; it is saved as a file for a print shop.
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
    await expect(page.getByText(t("poster:about.fan"))).toBeVisible();
    // The fan has no "everyone": that part is not offered.
    await expect(byRole(parts, "radio", t("poster:part.everyone"))).toHaveCount(
      0
    );

    await byRole(kinds, "radio", t("poster:kind.stems")).click();
    await expect(button(page, t("poster:guide.title"))).toBeVisible();
    await expect(parts).toHaveCount(0);
    // Every stem in a colour of its own; who married in keeps theirs.
    const colouring = combobox(page, t("poster:colouring.label"));
    await choose(colouring, t("poster:colouring.stem"));
    await expect(colouring).toHaveText(t("poster:colouring.stem"));

    await byRole(kinds, "radio", t("poster:kind.timeline")).click();
    await expect(
      byRole(parts, "radio", t("poster:part.everyone"))
    ).toBeChecked();

    await byRole(kinds, "radio", t("poster:kind.tree")).click();
    await button(page, t("poster:export.label")).click();
    const file = await saveFile(
      byRoleStarting(page, "menuitem", t("poster:export.svg"))
    );
    const svg = await readFile(file, "utf-8");
    expect(svg).toContain("<svg");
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
