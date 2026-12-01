import { ArrowUpRightIcon } from "lucide-react";
import { useMemo } from "react";

import { PersonChip } from "../../../components/person-chip";
import { useTranslation } from "../../../i18n";
import { useLabels } from "../../../lib/labels";
import { useSnapshot } from "../../../state/app";
import { parentFamiliesOf, siblingGroupsOf, unionsOf } from "../relatives";
import type { Union } from "../relatives";
import { DetailSection, EmptyNote } from "./section";

const LIST_CLASS = "-mx-2 flex flex-col";

interface FamilyLinkProps {
  familyId: string;
}

/** Quiet link to the family page of a union or parent family. */
const FamilyLink = ({ familyId }: FamilyLinkProps) => {
  const { t } = useTranslation("persons");
  return (
    <a
      aria-label={t("family.openFamily")}
      className="text-muted-foreground hover:bg-muted hover:text-foreground flex size-7 shrink-0 items-center justify-center rounded-md max-md:size-10"
      href={`#/families/${encodeURIComponent(familyId)}`}
      title={t("family.openFamily")}
    >
      <ArrowUpRightIcon aria-hidden="true" className="size-4" />
    </a>
  );
};

const Parents = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const families = useMemo(
    () => parentFamiliesOf(snapshot, personId),
    [snapshot, personId]
  );
  return (
    <DetailSection title={t("family.parents")}>
      {families.length === 0 ? (
        <EmptyNote>{t("family.noParents")}</EmptyNote>
      ) : null}
      {families.map((family) => (
        <div className="flex items-start gap-1" key={family.familyId}>
          <ul className={`${LIST_CLASS} min-w-0 flex-1`}>
            {family.parents.map((parent) => (
              <li key={parent.personId}>
                <PersonChip
                  className="w-full"
                  detail={t(`domain:parentRelation.${parent.relation}`)}
                  morphSlot={`parents:${family.familyId}`}
                  personId={parent.personId}
                />
              </li>
            ))}
          </ul>
          <FamilyLink familyId={family.familyId} />
        </div>
      ))}
    </DetailSection>
  );
};

const Siblings = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const labels = useLabels();
  const groups = useMemo(
    () => siblingGroupsOf(snapshot, personId),
    [snapshot, personId]
  );
  if (groups.full.length === 0 && groups.half.length === 0) {
    return null;
  }
  return (
    <DetailSection title={t("family.siblings")}>
      <ul className={LIST_CLASS}>
        {groups.full.map((siblingId) => (
          <li key={siblingId}>
            <PersonChip
              className="w-full"
              morphSlot="siblings"
              personId={siblingId}
            />
          </li>
        ))}
        {groups.half.map((sibling) => (
          <li key={sibling.personId}>
            <PersonChip
              className="w-full"
              detail={t("family.halfVia", {
                name: sibling.sharedParentIds
                  .map((parentId) => labels.person(parentId, "short"))
                  .join(", "),
              })}
              morphSlot="siblings"
              personId={sibling.personId}
            />
          </li>
        ))}
      </ul>
    </DetailSection>
  );
};

const UnionBlock = ({ union }: { union: Union }) => {
  const { t } = useTranslation("persons");
  const labels = useLabels();
  const { marriage } = union;
  const facts = [
    t(`domain:familyType.${union.type}`),
    marriage ? `∞ ${labels.date(marriage.dateValue, "short")}`.trim() : "",
    marriage ? labels.place(marriage.placeId, 1) : "",
  ].filter(Boolean);
  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-1">
        <div className="-mx-2 min-w-0 flex-1">
          {union.partnerId ? (
            <PersonChip
              className="w-full"
              morphSlot={`partner:${union.familyId}`}
              personId={union.partnerId}
            />
          ) : (
            <p className="text-muted-foreground px-2 py-1">
              {t("family.unknownPartner")}
            </p>
          )}
        </div>
        <FamilyLink familyId={union.familyId} />
      </div>
      <p className="text-muted-foreground text-xs">{facts.join(" · ")}</p>
      {union.children.length > 0 ? (
        <ul className="ms-4 mt-1.5 flex flex-col">
          {union.children.map((child) => (
            <li key={child.id}>
              <PersonChip
                className="w-full"
                morphSlot={`children:${union.familyId}`}
                personId={child.childId}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
};

const Unions = ({ personId }: { personId: string }) => {
  const { t } = useTranslation("persons");
  const snapshot = useSnapshot();
  const unions = useMemo(
    () => unionsOf(snapshot, personId),
    [snapshot, personId]
  );
  if (unions.length === 0) {
    return null;
  }
  return (
    <DetailSection title={t("family.unions")}>
      <div className="flex flex-col gap-4">
        {unions.map((union) => (
          <UnionBlock key={union.familyId} union={union} />
        ))}
      </div>
    </DetailSection>
  );
};

/**
 * The family around a person, for reading and walking the tree: parents
 * with the kind of relation, siblings, and each union with its children.
 */
export const FamilyOverview = ({ personId }: { personId: string }) => (
  <>
    <Parents personId={personId} />
    <Siblings personId={personId} />
    <Unions personId={personId} />
  </>
);
