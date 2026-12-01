import { Button } from "@ui-sdk/react/button";
import { Undo2Icon, XIcon } from "lucide-react";
import { useMemo } from "react";
import type { ReactNode } from "react";

import { RelationSelect } from "../../../components/editors/relation-select";
import { FormSection, GroupLabel } from "../../../components/form-section";
import { PersonAvatar } from "../../../components/person-avatar";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { parentFamiliesOf, unionsOf } from "../relatives";
import type { ParentFamily, Union } from "../relatives";
import { relationKey } from "./draft";
import type { SectionProps } from "./identity-section";

const toggled = (ids: readonly string[], id: string): string[] =>
  ids.includes(id) ? ids.filter((entry) => entry !== id) : [...ids, id];

const Relative = ({ personId }: { personId: string }) => {
  const labels = useLabels();
  const lifespan = labels.lifespan(personId);
  return (
    <span className="flex min-w-0 items-center gap-2">
      <PersonAvatar personId={personId} size="sm" />
      <span className="min-w-0 truncate font-medium">
        {labels.person(personId)}
      </span>
      {lifespan ? (
        <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
          {lifespan}
        </span>
      ) : null}
    </span>
  );
};

interface StagedRowProps {
  removed: boolean;
  /** Accessible names of the two states of the button. */
  removeLabel: string;
  restoreLabel: string;
  onToggle: () => void;
  /** Controls that only make sense while the link is kept. */
  extra?: ReactNode;
  children: ReactNode;
}

/** A link that can be marked for removal and brought back before saving. */
const StagedRow = ({
  removed,
  removeLabel,
  restoreLabel,
  onToggle,
  extra,
  children,
}: StagedRowProps) => {
  const { t } = useTranslation("persons");
  return (
    <div className="flex min-h-10 items-center gap-2">
      <div
        className={`min-w-0 flex-1 ${removed ? "line-through opacity-50" : ""}`}
      >
        {children}
      </div>
      {removed ? (
        <span className="text-muted-foreground shrink-0 text-xs">
          {t("edit.family.staged")}
        </span>
      ) : (
        extra
      )}
      <Button
        aria-label={removed ? restoreLabel : removeLabel}
        className="max-md:size-11"
        data-variant="ghost"
        onClick={onToggle}
      >
        {removed ? (
          <Undo2Icon aria-hidden="true" />
        ) : (
          <XIcon aria-hidden="true" />
        )}
      </Button>
    </div>
  );
};

interface ParentsProps extends SectionProps {
  family: ParentFamily;
}

const ParentsEntry = ({ family, draft, patch }: ParentsProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const removed = draft.removedChildLinks.includes(family.link.id);
  const names = family.parents
    .map((parent) => labels.person(parent.personId, "short"))
    .join(" & ");
  return (
    <li>
      <StagedRow
        onToggle={() => {
          patch({
            removedChildLinks: toggled(draft.removedChildLinks, family.link.id),
          });
        }}
        removed={removed}
        removeLabel={t("edit.family.leaveParents", { names })}
        restoreLabel={t("edit.family.restore", { name: names })}
      >
        <ul className="flex flex-col">
          {family.parents.map((parent) => (
            <li
              className="flex min-h-10 items-center gap-2"
              key={parent.personId}
            >
              <span className="min-w-0 flex-1">
                <Relative personId={parent.personId} />
              </span>
              {removed ? null : (
                <RelationSelect
                  label={t("family.relationTo", {
                    name: labels.person(parent.personId),
                  })}
                  onChange={(relation) => {
                    patch({
                      relations: {
                        ...draft.relations,
                        [relationKey(family.link.id, parent.slot)]: relation,
                      },
                    });
                  }}
                  value={
                    draft.relations[relationKey(family.link.id, parent.slot)] ??
                    parent.relation
                  }
                />
              )}
            </li>
          ))}
          {family.parents.length === 0 ? (
            <li className="text-muted-foreground flex min-h-10 items-center">
              {t("edit.family.noParentsInFamily")}
            </li>
          ) : null}
        </ul>
      </StagedRow>
    </li>
  );
};

interface UnionProps extends SectionProps {
  union: Union;
}

interface UnionChildProps extends SectionProps {
  linkId: string;
  childId: string;
}

const UnionChild = ({ linkId, childId, draft, patch }: UnionChildProps) => {
  const { t } = useTranslation("persons");
  const name = useLabels().person(childId);
  return (
    <li>
      <StagedRow
        onToggle={() => {
          patch({
            removedChildLinks: toggled(draft.removedChildLinks, linkId),
          });
        }}
        removed={draft.removedChildLinks.includes(linkId)}
        removeLabel={t("family.removeChild.label", { name })}
        restoreLabel={t("edit.family.restore", { name })}
      >
        <Relative personId={childId} />
      </StagedRow>
    </li>
  );
};

const UnionEntry = ({ union, draft, patch }: UnionProps) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const rowId = union.partnerRowId ?? "";
  const partner = union.partnerId
    ? labels.person(union.partnerId, "short")
    : t("family.unknownPartner");
  const facts = [
    t(`domain:familyType.${union.type}`),
    union.marriage
      ? `∞ ${labels.date(union.marriage.dateValue, "short")}`.trim()
      : "",
  ].filter(Boolean);
  return (
    <li className="py-1">
      <StagedRow
        extra={
          <span className="text-muted-foreground shrink-0 text-xs max-md:hidden">
            {facts.join(" · ")}
          </span>
        }
        onToggle={() => {
          patch({
            removedPartnerRows: toggled(draft.removedPartnerRows, rowId),
          });
        }}
        removed={draft.removedPartnerRows.includes(rowId)}
        removeLabel={t("edit.family.leaveUnion", { name: partner })}
        restoreLabel={t("edit.family.restore", { name: partner })}
      >
        {union.partnerId ? (
          <Relative personId={union.partnerId} />
        ) : (
          <span className="text-muted-foreground">{partner}</span>
        )}
      </StagedRow>
      {union.children.length > 0 ? (
        <ul className="ms-8 flex flex-col">
          {union.children.map((child) => (
            <UnionChild
              childId={child.childId}
              draft={draft}
              key={child.id}
              linkId={child.id}
              patch={patch}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
};

/**
 * The existing family links: how the person relates to each parent, and
 * which links to dissolve. All of it is staged until the page is saved.
 */
export const FamilySection = ({
  personId,
  draft,
  patch,
}: SectionProps & { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const families = useMemo(
    () => parentFamiliesOf(snapshot, personId),
    [snapshot, personId]
  );
  const unions = useMemo(
    () => unionsOf(snapshot, personId),
    [snapshot, personId]
  );
  if (families.length === 0 && unions.length === 0) {
    return null;
  }
  return (
    <FormSection hint={t("edit.family.hint")} title={t("edit.family.title")}>
      {families.length > 0 ? (
        <div className="flex flex-col gap-1">
          <GroupLabel>{t("family.parents")}</GroupLabel>
          <ul className="flex flex-col">
            {families.map((family) => (
              <ParentsEntry
                draft={draft}
                family={family}
                key={family.familyId}
                patch={patch}
              />
            ))}
          </ul>
        </div>
      ) : null}
      {unions.length > 0 ? (
        <div className="flex flex-col gap-1">
          <GroupLabel>{t("family.unions")}</GroupLabel>
          <ul className="flex flex-col">
            {unions.map((union) => (
              <UnionEntry
                draft={draft}
                key={union.familyId}
                patch={patch}
                union={union}
              />
            ))}
          </ul>
        </div>
      ) : null}
    </FormSection>
  );
};
