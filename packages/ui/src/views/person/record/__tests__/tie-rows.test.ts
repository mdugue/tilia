import { expect, test } from "bun:test";

import { i18n, initI18n } from "../../../../i18n";
import { roleWord, tieLabel } from "../tie-rows";

await initI18n("de");
const t = i18n.getFixedT("de", "persons");

test("a role reads in the word for a man or a woman", () => {
  expect(roleWord(t, "godparent", { sex: "M" })).toBe("Pate");
  expect(roleWord(t, "godparent", { sex: "F" })).toBe("Patin");
  expect(roleWord(t, "godparent", { sex: "U" })).toBe("Pate/Patin");
});

test("a witness at a wedding is a Trauzeuge", () => {
  expect(roleWord(t, "witness", { sex: "F", wedding: true })).toBe(
    "Trauzeugin"
  );
  expect(roleWord(t, "witness", { sex: "M" })).toBe("Zeuge");
});

test("the words of the file come before the role", () => {
  expect(
    tieLabel(t, { role: "witness", roleDetail: "Brautvater" }, { sex: "M" })
  ).toBe("Brautvater");
});
