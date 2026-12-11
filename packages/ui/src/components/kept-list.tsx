import { useTranslation } from "../i18n";
import type { KeptSummary } from "../lib/kept-structures";

/**
 * What a GEDCOM file held that Urahn keeps without showing it, by kind;
 * the open kinds name their tags. Used after an import and in "Prüfung".
 */
export const KeptList = ({ groups }: { groups: readonly KeptSummary[] }) => {
  const { t } = useTranslation("transfer");
  return (
    <ul className="flex list-disc flex-col gap-1 ps-5">
      {groups.map((group) => (
        <li key={group.group}>
          {t(`report.kept.groups.${group.group}`, { count: group.count })}
          {group.tags.length > 0 ? (
            <span className="font-mono text-xs">
              {" "}
              ({group.tags.join(", ")})
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
};
