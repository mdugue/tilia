import { expect, test } from "bun:test";

import { toKurrent } from "../kurrent";

test("writes a text the way the Kurrent typeface needs it", () => {
  // Ligatures stand on characters of their own: ch, ff and nn.
  expect(toKurrent("Ida Marie Hoffmann")).toBe("Ida Marie HoèmaÉ");
  expect(toKurrent("Fischer")).toBe("Fisàer");
  // The round s ends a word or a syllable, the long s opens one.
  expect(toKurrent("Hans Hausmann")).toBe("Han$ Hau$maÉ");
  expect(toKurrent("Schleswig")).toBe("Sàle$wig");
  expect(toKurrent("Kasper")).toBe("Kasper");
  expect(toKurrent("Kassel")).toBe("Kaóel");
  // Accents are taken off, since the font keeps its ligatures there.
  expect(toKurrent("René")).toBe("Rene");
  expect(toKurrent("Müller")).toBe("Müller");
});
