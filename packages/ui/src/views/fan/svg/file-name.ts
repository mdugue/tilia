const COMBINING_MARKS = /\p{M}+/gu;
const UNSAFE = /[^a-z0-9]+/gu;
const EDGE_DASHES = /^-+|-+$/gu;
const SHARP_S = /ß/gu;

/** "fan-johann-gottfried-lindner.svg": ASCII only, safe on every OS. */
export const chartFileName = (kind: string, personName: string): string => {
  const slug = personName
    .toLowerCase()
    .replaceAll(SHARP_S, "ss")
    .normalize("NFD")
    .replaceAll(COMBINING_MARKS, "")
    .replaceAll(UNSAFE, "-")
    .replaceAll(EDGE_DASHES, "");
  return `${[kind, slug].filter(Boolean).join("-")}.svg`;
};
