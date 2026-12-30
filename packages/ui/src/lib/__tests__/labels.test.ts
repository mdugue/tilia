import { expect, test } from "bun:test";

import de from "../../i18n/locales/de/domain";
import { eventTitle } from "../labels";

const types: Record<string, string> = de.eventType;

const translate = (key: string, options: { event?: string }): string =>
  key === "domain:eventNegated"
    ? de.eventNegated.replace("{{event}}", options.event ?? "")
    : (types[key.split(".")[1] ?? ""] ?? "");

test("an event that did not happen says so in its title", () => {
  const marriage = { customLabel: null, type: "marriage" } as const;
  expect(eventTitle(marriage, translate)).toBe("Heirat");
  expect(eventTitle({ ...marriage, isNegated: true }, translate)).toBe(
    "Heirat (nicht geschehen)"
  );
  const custom = { customLabel: "Lotterie", type: "custom" } as const;
  expect(eventTitle({ ...custom, isNegated: true }, translate)).toBe(
    "Lotterie (nicht geschehen)"
  );
});
