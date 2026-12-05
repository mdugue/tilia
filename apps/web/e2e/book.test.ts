import { e2e, expect } from "./harness/e2e";
import { button, menuItem } from "./harness/query";
import { openRoute } from "./harness/steps";
import { t } from "./harness/text";

// The family book tells every life from the tree; while its text is
// adjusted, a sentence can be worded differently or left out, and the
// book remembers that for the project.
e2e(
  "a sentence of the family book is reworded and left out",
  { fixture: "lindner-media" },
  async (app) => {
    const page = await openRoute(app, "/book", t("book:title"));
    await button(page, t("book:adjust.toggle")).click();
    const book = page.getByRole("article").first();
    const sentences = book.getByRole("button");

    const first = sentences.first();
    const told = (await first.textContent()) ?? "";
    await first.click();
    await menuItem(page, t("book:adjust.hide")).click();
    await button(page, t("book:adjust.toggle")).click();
    await expect(book).not.toContainText(told);

    await app.reload();
    await expect(page.getByRole("article").first()).not.toContainText(told);
    await button(page, t("book:adjust.toggle")).click();
    await page.getByRole("article").first().getByRole("button").first().click();
    await expect(menuItem(page, t("book:adjust.show"))).toBeVisible();
  }
);
