import { expect, test } from "bun:test";

import { createClient } from "@libsql/client";

import { resendMailer } from "../mail.ts";
import { accountsFrom, invitedFrom } from "../service.ts";
import { tursoHost } from "../tree-host.ts";

const inMemory = () => createClient({ url: ":memory:" });

const recorded = (answer: () => Response) => {
  const calls: { body: unknown; method?: string; url: string }[] = [];
  const request = async (url: string, init: RequestInit) => {
    const body: unknown =
      typeof init.body === "string" ? JSON.parse(init.body) : null;
    calls.push({ body, method: init.method, url });
    return await Promise.resolve(answer());
  };
  return { calls, request };
};

const hostWith = (request: ReturnType<typeof recorded>["request"]) =>
  tursoHost({
    apiToken: "api",
    clientFor: inMemory,
    group: "atelier",
    groupToken: "group",
    organization: "urahn",
    request,
  });

test("a new tree gets a database in the group", async () => {
  const { calls, request } = recorded(() =>
    Response.json({ database: { Hostname: "tree-1-urahn.turso.io" } })
  );
  expect(await hostWith(request).create("1")).toBe(
    "libsql://tree-1-urahn.turso.io"
  );
  expect(calls).toEqual([
    {
      body: { group: "atelier", name: "tree-1" },
      method: "POST",
      url: "https://api.turso.tech/v1/organizations/urahn/databases",
    },
  ]);
});

test("a database that is gone already counts as deleted", async () => {
  const gone = recorded(() => new Response(null, { status: 404 }));
  await hostWith(gone.request).remove("1");
  expect(gone.calls[0]?.method).toBe("DELETE");
  const failing = recorded(() => new Response(null, { status: 500 }));
  await expect(hostWith(failing.request).remove("1")).rejects.toThrow("500");
});

test("the mail carries the link in the language of the page", async () => {
  const { calls, request } = recorded(() => Response.json({ id: "1" }));
  await resendMailer(
    { apiKey: "key", from: "Atelier <a@urahn.app>" },
    request
  )({
    email: "ada@example.com",
    language: "de",
    link: "https://atelier.urahn.app/#sign-in=abc",
    minutes: 15,
  });
  expect(calls[0]?.body).toMatchObject({
    subject: "Dein Link für Urahn Atelier",
    to: ["ada@example.com"],
  });
  expect(JSON.stringify(calls[0]?.body)).toContain(
    "https://atelier.urahn.app/#sign-in=abc"
  );
});

test("without all settings there are no accounts", () => {
  expect(accountsFrom({ TURSO_GROUP: "atelier" }, inMemory)).toBeNull();
});

test("the list of the invited is read with spaces and capitals", () => {
  expect([...invitedFrom(" Ada@Example.com, ,ben@example.com")]).toEqual([
    "ada@example.com",
    "ben@example.com",
  ]);
});
