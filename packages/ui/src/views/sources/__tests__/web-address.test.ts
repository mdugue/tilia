import { expect, test } from "bun:test";

import { webAddressOf } from "../web-address";

test("an address leads out of the app, with or without its scheme", () => {
  expect(webAddressOf(" https://archiv.de/1 ")).toBe("https://archiv.de/1");
  expect(webAddressOf("http://nas:8080/scan")).toBe("http://nas:8080/scan");
  expect(webAddressOf("www.archiv.de/1?pg=2")).toBe(
    "https://www.archiv.de/1?pg=2"
  );
});

test("text that is no web address is not a link", () => {
  for (const text of [
    "data:text/html,1",
    "mailto:archiv@example.org",
    "file:///C:/Scans/1.jpg",
    "S. 12",
    "Lesesaal",
    "",
  ]) {
    expect(webAddressOf(text)).toBeNull();
  }
});
