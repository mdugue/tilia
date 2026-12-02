import type { NameInput } from "@tilia/core";

/**
 * Reads a typed name as given names and surname: "Anna Maria Wolf" and
 * "Wolf, Anna Maria" both give Anna Maria as given names. One word alone
 * is a given name.
 */
export const nameFromText = (text: string): NameInput => {
  const [before, ...after] = text.split(",").map((part) => part.trim());
  if (after.length > 0) {
    return {
      given: after.join(" ").trim() || null,
      surname: before || null,
    };
  }
  const words = text.trim().split(/\s+/u);
  const surname = words.length > 1 ? words.pop() : undefined;
  return { given: words.join(" ") || null, surname: surname ?? null };
};
