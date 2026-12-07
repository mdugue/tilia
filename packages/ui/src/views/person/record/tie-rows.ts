import type { ParticipantRole } from "@urahn/core";
import type { TFunction } from "i18next";

/** How a tie reads: the words of the file or the user, else its role. */
export const tieLabel = (
  t: TFunction<"persons">,
  fields: { role: ParticipantRole; roleDetail: string | null }
): string => {
  const words = fields.roleDetail?.trim();
  if (words) {
    return words;
  }
  return fields.role === "other"
    ? t("ties.unnamed")
    : t(`domain:role.${fields.role}`);
};

/**
 * As the rows of the family above: the label in front, the person beside
 * it (with the role and its words while editing), what ends the row last.
 * On a narrow page the label stands above the person.
 */
export const ROW =
  "grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-start gap-x-6 @2xl:grid-cols-[8rem_minmax(0,1fr)_auto]";
export const ROW_LABEL =
  "record-label text-muted-foreground col-start-1 row-start-1 m-0 min-w-0 font-normal";
export const ROW_PERSON =
  "col-span-2 col-start-1 row-start-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 @2xl:col-span-1 @2xl:col-start-2 @2xl:row-start-1";
export const ROW_END = "col-start-2 row-start-1 @2xl:col-start-3";
