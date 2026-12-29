import { useCallback } from "react";

import { useTranslation } from "../../i18n";
import { contextOf, isWedding, sexOf, tieLabel } from "../../lib/roles";
import { useSnapshot } from "../../state/app";
import type { CircleMember } from "./layout";

/** What a member is to the person in the middle, in a word or two. */
export const useRoleLine = () => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  return useCallback(
    (member: CircleMember, middle: string): string => {
      const sex = sexOf(snapshot, member.personId);
      if (member.kin) {
        return t(`graph:circle.kin.${member.kin}`, { context: contextOf(sex) });
      }
      if (!member.role) {
        return "";
      }
      // On our side the word is for the person in the middle: "Patin von".
      const wordOf = (
        role: NonNullable<CircleMember["role"]>,
        side: CircleMember["side"],
        wedding: boolean
      ): string =>
        side === "ours"
          ? t("ties.of", {
              relation: tieLabel(t, role, {
                sex: sexOf(snapshot, middle),
                wedding,
              }),
            })
          : tieLabel(t, role, { sex, wedding });
      if (member.occasions.length === 0) {
        return wordOf(member.role, member.side, member.wedding);
      }
      // Each role once, in the order the entries name them: "Pate, Trauzeuge".
      const words = [
        ...new Set(
          member.occasions.map((occasion) =>
            wordOf(occasion, occasion.side, isWedding(occasion.event.type))
          )
        ),
      ];
      if (words.length === 1 && member.occasions.length > 1) {
        return t("graph:circle.often", {
          count: member.occasions.length,
          relation: words[0],
        });
      }
      return words.join(", ");
    },
    [t, snapshot]
  );
};
