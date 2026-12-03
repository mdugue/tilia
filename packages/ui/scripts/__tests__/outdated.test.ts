import { expect, test } from "bun:test";

import { LOCALES } from "@urahn/core";

import { outdatedScript } from "../outdated";

const ARROW = /[=]>/u;
const DECLARATION = /\b(?:const|let)\s/u;

test("the notice for old browsers is written in syntax of any age", () => {
  for (const kind of ["web", "desktop"] as const) {
    const script = outdatedScript({ kind });
    expect(script).not.toMatch(ARROW);
    expect(script).not.toMatch(DECLARATION);
    expect(script).toContain("Promise.withResolvers");
    // A closing tag inside the script would end it early.
    expect(script).not.toContain("</script");
  }
});

test("the notice knows every language of the app, and leaves a current browser alone", () => {
  const script = outdatedScript({ kind: "web" });
  for (const language of LOCALES) {
    expect(script).toContain(`"${language}":{`);
  }
  // In a current browser the script ends before it touches the page.
  expect(script.indexOf("{return}")).toBeLessThan(script.indexOf("document"));
});
