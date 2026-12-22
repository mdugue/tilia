/**
 * Keys under which two rows of the same kind say the same: a name, an
 * event. Merging a file pairs rows by them (D-106), and the fingerprint of a
 * record is made of them (D-115), so both read a record the same way.
 */

const SPACES = /\s+/gu;

/** Text compared without case and runs of spaces. */
export const norm = (value: string | null | undefined): string =>
  value ? value.trim().toLowerCase().replaceAll(SPACES, " ") : "";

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
