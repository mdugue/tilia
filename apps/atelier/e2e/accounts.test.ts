import { afterAll } from "bun:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { createClient } from "@libsql/client";
import type { BrowserContext, Page, Route } from "@playwright/test";
import { DEMO_PROJECT_NAME, demoText } from "@urahn/core";
import { e2e, expect } from "@urahn/web/e2e/e2e";
import { button, dialog, menuItem, textbox } from "@urahn/web/e2e/query";
import { t } from "@urahn/web/e2e/text";

import { fileHost } from "../scripts/accounts-in-dev";
import { createAccounts } from "../server/accounts/service";
import type { Accounts } from "../server/accounts/service";
import { SIGN_IN_TEXTS } from "../src/account/texts";

const DEMO_NAME = demoText("de", DEMO_PROJECT_NAME);
const PERSON = "Sabine Wolf";
const OVERVIEW = /overview$/u;
const EMAIL = "ada@example.com";
const texts = SIGN_IN_TEXTS.de;

const folders: string[] = [];

afterAll(() => {
  for (const folder of folders) {
    rmSync(folder, { force: true, recursive: true });
  }
});

/** The real server of the accounts, with files for databases and no mail. */
const serve = (origin: string) => {
  const folder = mkdtempSync(path.join(tmpdir(), "atelier-e2e-"));
  folders.push(folder);
  const links: string[] = [];
  const accounts = createAccounts({
    baseUrl: origin,
    client: createClient({ url: `file:${path.join(folder, "accounts.db")}` }),
    host: fileHost(folder),
    invited: new Set([EMAIL]),
    secret: "a-secret-for-tests-only-0123456789-abcdefgh",
    sendMail: async ({ link }) => {
      links.push(link);
      await Promise.resolve();
    },
  });
  return { accounts, links };
};

const answer = async (
  route: Route,
  ask: (request: Request) => Promise<Response>
): Promise<void> => {
  const asked = route.request();
  const body = asked.postDataBuffer();
  const response = await ask(
    new Request(asked.url(), {
      body: body ? new Uint8Array(body) : undefined,
      headers: {
        ...(await asked.allHeaders()),
        // Added on the way out by the browser and by Vercel.
        "sec-fetch-site": "same-origin",
        "x-real-ip": "10.0.0.1",
      },
      method: asked.method(),
    })
  );
  const bytes = new Uint8Array(await response.arrayBuffer());
  const headers = Object.fromEntries(response.headers);
  const packed = headers["content-encoding"] === "gzip";
  delete headers["content-encoding"];
  const cookies = response.headers.getSetCookie();
  await route.fulfill({
    body: Buffer.from(packed ? Bun.gunzipSync(bytes) : bytes),
    headers: {
      ...headers,
      ...(cookies.length > 0 ? { "set-cookie": cookies.join("\n") } : {}),
    },
    status: response.status,
  });
};

/** Has the accounts answer what a page asks `/api/` for. */
const connect = async (
  context: BrowserContext,
  accounts: Accounts
): Promise<void> => {
  await context.route("**/api/auth/**", async (route) => {
    await answer(route, accounts.auth);
  });
  await context.route("**/api/trees", async (route) => {
    await answer(route, accounts.trees);
  });
};

/** Signs in and waits for the project that opens then. */
const signIn = async (
  page: Page,
  { links, origin }: { links: string[]; origin: string },
  project: string,
  linkOpens: "here" | "new tab"
): Promise<Page> => {
  await page.goto(`${origin}/`);
  await textbox(page, texts.email).fill(EMAIL);
  await button(page, texts.send).click();
  await expect(page.getByText(texts.sent)).toBeVisible();
  const link = links.at(-1) ?? "";
  // Most programs open the link in a tab of its own.
  const opened = linkOpens === "here" ? page : await page.context().newPage();
  await opened.goto(link);
  await button(opened, texts.confirm).click();
  await expect(button(opened, t("shell:project.menu"))).toHaveText(project);
  return opened;
};

e2e(
  "a tree copied to the account is there on the next device one signs in on",
  async (app) => {
    const { origin } = new URL(app.page.url());
    const { accounts, links } = serve(origin);
    const phone = app.page;
    await connect(phone.context(), accounts);
    // The project of this browser is still there, beside those of the account.
    await signIn(phone, { links, origin }, DEMO_NAME, "here");

    await button(phone, t("shell:project.menu")).click();
    await menuItem(phone, t("shell:project.duplicate")).click();
    const copying = dialog(phone, t("shell:project.duplicateTitle"));
    await textbox(copying, t("start:create.nameLabel")).fill("Familie Meier");
    await button(copying, t("shell:project.duplicateAction")).click();
    await expect(button(phone, t("shell:project.menu"))).toHaveText(
      "Familie Meier"
    );

    const browser = phone.context().browser();
    const second = await browser?.newContext({ locale: "de-DE" });
    if (!second) {
      throw new Error("No second browser context.");
    }
    try {
      await connect(second, accounts);
      const laptop = await second.newPage();
      const opened = await signIn(
        laptop,
        { links, origin },
        "Familie Meier",
        "new tab"
      );
      await opened.goto(
        `${opened.url().replace(OVERVIEW, "")}person/${app.demo.personId(PERSON)}`
      );
      await expect(opened.getByRole("heading", { level: 1 })).toHaveText(
        PERSON
      );
    } finally {
      await second.close();
    }

    await phone.goto(`${origin}/#/settings`);
    await button(phone, t("atelier:account.signOut")).click();
    await expect(textbox(phone, texts.email)).toBeVisible();
  }
);
