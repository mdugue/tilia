/**
 * Keys under which two rows of the same kind say the same: a name, an
 * event. Merging a file pairs rows by them (D-106), and the fingerprint of a
 * record is made of them (D-115), so both read a record the same way.
 */

const SPACES = /\s+/gu;

/** Text compared without case and runs of spaces. */
export const norm = (value: string | null | undefined): string =>
  value ? value.trim().toLowerCase().replaceAll(SPACES, " ") : "";

/** Every word of `said` stands in `text`; "Nr. 1" does not in "Nr. 12". */
export const isSaidIn = (said: string, text: string): boolean =>
  said === text || ` ${norm(text)} `.includes(` ${norm(said)} `);

const PARAGRAPH = "\n\n";

/** The texts below each other, each that says something new once. */
export const joinedText = (
  texts: readonly (string | null | undefined)[]
): string | null => {
  let kept: string[] = [];
  for (const text of texts) {
    const said = text?.trim();
    if (said && !kept.some((other) => isSaidIn(said, other))) {
      // One that says all of an earlier one takes its place.
      kept = [...kept.filter((other) => !isSaidIn(other, said)), said];
    }
  }
  return kept.length > 0 ? kept.join(PARAGRAPH) : null;
};

export const nameKey = (name: {
  type?: string | null;
  prefix?: string | null;
  given?: string | null;
  callName?: string | null;
  nickname?: string | null;
  surnamePrefix?: string | null;
  surname?: string | null;
  suffix?: string | null;
}): string =>
  [
    name.type ?? "birth",
    name.prefix,
    name.given,
    name.callName,
    name.nickname,
    name.surnamePrefix,
    name.surname,
    name.suffix,
  ]
    .map(norm)
    .join("|");

export const eventKey = (
  event: {
    type: string;
    customLabel?: string | null;
    dateValue?: string | null;
    value?: string | null;
    isNegated?: boolean | null;
  },
  placeId: string | null
): string =>
  [
    event.type,
    // The label names a custom event; on others a file may or may not
    // carry one (a person's marriage is written as `EVEN` with `TYPE`).
    event.type === "custom" ? norm(event.customLabel) : "",
    norm(event.dateValue),
    placeId ?? "",
    norm(event.value),
    event.isNegated ? "no" : "",
  ].join("|");
