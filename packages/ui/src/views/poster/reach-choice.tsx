import { Button } from "@ui-sdk/react/button";
import { XIcon } from "lucide-react";

import { OptionSelect } from "../../components/editors/form-parts";
import { useTranslation } from "../../i18n";
import { useLabels } from "../../lib/labels";
import { SectionTitle } from "./section-title";

/** The degrees of kinship a poster can be held to; 0 stands for all. */
const REACHES = [0, 1, 2, 3, 4, 5, 6] as const;

export interface Scope {
  /** Only relatives this many degrees away; null: all. */
  reach: number | null;
  onReach: (reach: number | null) => void;
  /** Persons whose branch is cut off. */
  cut: readonly string[];
  onRestore: (personId: string) => void;
  /** Blood relatives the reach leaves out, once the poster is laid out. */
  left: number | undefined;
}

/**
 * How far a poster reaches, the same for every kind: a degree of kinship
 * for the whole, and the branches cut by hand, each with its way back.
 */
export const ReachChoice = ({
  scope: { reach, onReach, cut, onRestore, left },
}: {
  scope: Scope;
}) => {
  const { t } = useTranslation("poster");
  const labels = useLabels();
  return (
    <>
      <OptionSelect
        label={t("reach.label")}
        onChange={(next) => {
          onReach(next === "0" ? null : Number(next));
        }}
        options={REACHES.map((value) => ({
          label: value === 0 ? t("reach.all") : t(`reach.d${value}`),
          value: String(value),
        }))}
        value={String(reach ?? 0)}
      />
      <p className="text-muted-foreground m-0 text-xs">
        {reach === null || !left
          ? t("reach.hint")
          : t("reach.left", { count: left })}
      </p>
      <SectionTitle>{t("cut.title")}</SectionTitle>
      {cut.length === 0 ? (
        <p className="text-muted-foreground m-0 text-xs">{t("cut.hint")}</p>
      ) : (
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {cut.map((personId) => (
            <li key={personId}>
              <Button
                aria-label={`${labels.person(personId)}: ${t("cut.restore")}`}
                className="h-7 rounded-full ps-3 pe-2 text-xs"
                data-variant="outline"
                onClick={() => {
                  onRestore(personId);
                }}
              >
                {labels.person(personId)}
                <XIcon aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
};
