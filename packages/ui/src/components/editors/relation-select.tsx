import { PARENT_RELATIONS } from "@tilia/core";
import type { ParentRelation } from "@tilia/core";
import { useMemo } from "react";

import { useTranslation } from "../../i18n";
import { OptionSelect } from "./form-parts";

interface RelationSelectProps {
  /** Accessible name, e.g. "Relation to Johann Lindner". */
  label: string;
  value: ParentRelation;
  onChange: (relation: ParentRelation) => void;
}

/** Compact select for how a child relates to one parent. */
export const RelationSelect = ({
  label,
  value,
  onChange,
}: RelationSelectProps) => {
  const { t } = useTranslation("domain");
  const options = useMemo(
    () =>
      PARENT_RELATIONS.map((relation) => ({
        label: t(`parentRelation.${relation}`),
        value: relation,
      })),
    [t]
  );
  return (
    <OptionSelect
      className="text-muted-foreground h-7 shrink-0 px-1.5 text-xs"
      compact
      label={label}
      onChange={onChange}
      options={options}
      value={value}
    />
  );
};
