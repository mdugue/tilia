// The languages a video is made in. English comes first: it reaches the most
// people; German is kept beside it.

export const LANGS = ["en", "de"] as const;
export type Lang = (typeof LANGS)[number];

const isLang = (value: string | undefined): value is Lang =>
  LANGS.some((lang) => lang === value);

/** `--lang de` on the command line, else English. */
export const langFromArgs = (args: string[]): Lang => {
  const value = args[args.indexOf("--lang") + 1];
  if (!args.includes("--lang")) {
    return "en";
  }
  if (!isLang(value)) {
    throw new Error(`--lang takes one of ${LANGS.join(", ")}.`);
  }
  return value;
};
