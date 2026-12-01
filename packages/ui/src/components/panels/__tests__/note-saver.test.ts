import { expect, test } from "bun:test";

import { createNoteSaver } from "../note-saver";

const recorder = (succeeds = true) => {
  const calls: string[] = [];
  const saver = createNoteSaver(async (body) => {
    calls.push(body);
    return await Promise.resolve(succeeds);
  });
  return { calls, saver };
};

test("stores what is left in the field, trimmed", async () => {
  const { saver, calls } = recorder();
  expect(await saver.save("  Trauzeugen prüfen \n")).toBe(true);
  expect(calls).toEqual(["Trauzeugen prüfen"]);
});

test("stores nothing for an empty field", async () => {
  const { saver, calls } = recorder();
  expect(await saver.save("  \n ")).toBe(false);
  expect(calls).toEqual([]);
});

test("stores the same words once, however often they are handed over", async () => {
  const { saver, calls } = recorder();
  // Losing the focus and the button, while the first is still being stored.
  const results = await Promise.all([
    saver.save("Kirchenbuch fehlt"),
    saver.save("Kirchenbuch fehlt"),
  ]);
  expect(results).toEqual([true, false]);
  // The page goes away after the text was stored, before the field is empty.
  expect(await saver.save("Kirchenbuch fehlt")).toBe(false);
  expect(calls).toEqual(["Kirchenbuch fehlt"]);
});

test("stores the same words again once they were typed anew", async () => {
  const { saver, calls } = recorder();
  await saver.save("siehe oben");
  saver.edited();
  await saver.save("siehe oben");
  expect(calls).toEqual(["siehe oben", "siehe oben"]);
});

test("tries again after a failure", async () => {
  const { saver, calls } = recorder(false);
  expect(await saver.save("Notiz")).toBe(false);
  expect(await saver.save("Notiz")).toBe(false);
  expect(calls).toEqual(["Notiz", "Notiz"]);
});
