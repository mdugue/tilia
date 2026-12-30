import type {
  Conflict,
  ConflictSide,
  ConflictWords,
  TreeSnapshot,
} from "@urahn/core";
import { useMemo } from "react";

import { useTranslation } from "../../i18n";
import { useRecordWords } from "../sanity/duplicates/words";
import { useMergeWords } from "./words";

type Trees = Readonly<Record<ConflictSide, TreeSnapshot>>;

/** How the page puts what only one side can be right about. */
export interface DifferingWords {
  /** What it is about: a person, a couple, a place, a source. */
  subject: (conflict: Conflict, here: TreeSnapshot) => string;
  /** "Autor", "Verhältnis zu Anna Lang". */
  label: (conflict: Conflict, here: TreeSnapshot) => string;
  value: (conflict: Conflict, side: ConflictSide, trees: Trees) => string;
  /** Keeps what does not hold: "Beim Import nicht ausgewählt: Autor: …". */
  note: ConflictWords;
}

export const useDifferingWords = (): DifferingWords => {
  const { t } = useTranslation("transfer");
  const records = useRecordWords();
  const persons = useMergeWords();
  return useMemo(() => {
    const words: DifferingWords = {
      label: (conflict, here) => {
        if (conflict.kind === "relation") {
          return t("persons:family.relationTo", {
            name: persons.person(here, conflict.parentId),
          });
        }
        if (conflict.kind === "sex") {
          return t("persons:sex");
        }
        if (conflict.kind === "union") {
          return t("registers:families.fields.type");
        }
        return conflict.field === "text"
          ? t("sources:fields.text")
          : records.field(conflict.kind, conflict.field);
      },
      note: (conflict, side, trees) =>
        t("merge.differs.note", {
          value: `${words.label(conflict, trees.here)}: ${words.value(conflict, side, trees)}`,
        }),
      subject: (conflict, here) => {
        if (conflict.kind === "relation" || conflict.kind === "sex") {
          return persons.person(here, conflict.hereId);
        }
        return conflict.kind === "union"
          ? persons.persons(
              here,
              (here.partnersByFamily.get(conflict.hereId) ?? []).map(
                ({ personId }) => personId
              )
            )
          : records.name(here, conflict.kind, conflict.hereId);
      },
      value: (conflict, side, trees) => {
        if ("theirs" in conflict) {
          const says = side === "here" ? conflict.here : conflict.theirs;
          const list = {
            relation: "parentRelation",
            sex: "sex",
            union: "familyType",
          }[conflict.kind];
          return t(`domain:${list}.${says}`);
        }
        const { field, kind } = conflict;
        const tree = trees[side];
        const id = side === "here" ? conflict.hereId : conflict.incomingId;
        if (field === "text") {
          return tree.sources.get(id)?.text?.trim() ?? "";
        }
        const value = records.value(tree, kind, id, field);
        // The shelf mark is one of its archive, and goes with it.
        return field === "repository"
          ? [value, records.value(tree, kind, id, "callNumber")]
              .filter(Boolean)
              .join(", ")
          : value;
      },
    };
    return words;
  }, [t, records, persons]);
};
