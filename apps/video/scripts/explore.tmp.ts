import { chromium } from "@playwright/test";
import { initI18n } from "@urahn/ui/i18n";

import { demoProject } from "./demo";
import { serveApp } from "./serve-app";
const OUT =
  "/tmp/claude-0/-home-user/095ee6d5-5868-547f-a3cd-9a86948e6ec4/scratchpad/explore";
const server = serveApp(await demoProject());
const b = await chromium.launch({
  executablePath: "/opt/pw-browsers/chromium",
});
const ctx = await b.newContext({
  viewport: { width: 1280, height: 720 },
  locale: "en-US",
  colorScheme: "light",
  acceptDownloads: true,
});
await ctx.addInitScript(() => {
  Reflect.deleteProperty(globalThis, "showSaveFilePicker");
});
const page = await ctx.newPage();
const i18n = await initI18n("en");
await page.goto(`http://127.0.0.1:${server.port}/?e2e=demo#/overview`);
await page
  .getByRole("checkbox", { name: i18n.t("welcome:again.label") })
  .uncheck();
await page
  .getByRole("button", { name: i18n.t("welcome:dismiss.project") })
  .click();
await page.waitForTimeout(2500);
const snap = async (n: string) => {
  await page.screenshot({ path: `${OUT}/${n}.png` });
  await Bun.write(
    `${OUT}/${n}.aria.yml`,
    await page.locator("body").ariaSnapshot()
  );
};
await snap("b-overview");
await page.getByRole("button", { name: "In this browser only" }).click();
await page.waitForTimeout(1200);
await snap("b-status");
const dl = page.waitForEvent("download");
await page
  .getByRole("dialog")
  .getByRole("button", { name: "Save a backup" })
  .click();
const d = await dl;
console.log("download", d.suggestedFilename());
await page.waitForTimeout(1500);
await snap("b-after");
await page.getByRole("dialog").getByRole("button", { name: "Export…" }).click();
await page.waitForTimeout(1500);
await snap("b-export");
await b.close();
server.stop();
