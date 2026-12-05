import type { DiagramParentLink } from "@urahn/core";
import type { CSSProperties } from "react";

import { useTranslation } from "../../i18n";

interface RelationBadgeProps {
  relation: NonNullable<DiagramParentLink["relation"]>;
  className?: string;
  style?: CSSProperties;
}

/** A parent link that is not by birth ("adoptiert"), on the drawing and in the list. */
export const RelationBadge = ({
  relation,
  className = "",
  style,
}: RelationBadgeProps) => {
  const { t } = useTranslation("kinship");
  return (
    <span
      className={`border-warning/40 bg-warning-soft text-warning rounded-full border px-1.5 leading-4 whitespace-nowrap ${className}`}
      style={style}
    >
      {t(`domain:parentRelation.${relation}`)}
    </span>
  );
};
